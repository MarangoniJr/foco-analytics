"""Cliente HTTP para Azure AD + REST API do Power BI (fluxo "App owns data" / Service Principal).

Este modulo nao conhece o banco de dados: sempre recebe as credenciais (client_id, tenant_id,
client_secret) explicitamente do chamador, que e quem sabe de onde elas vieram (hoje, do
PowerBiConnector salvo no banco).
"""

import time
from dataclasses import dataclass

import httpx

AAD_SCOPE = "https://analysis.windows.net/powerbi/api/.default"
POWERBI_API_BASE = "https://api.powerbi.com/v1.0/myorg"

# Cache em memoria do token AAD por conjunto de credenciais, pra nao autenticar de novo a cada
# embed solicitado (o token dura ~1h). Chave: (client_id, tenant_id, client_secret).
_token_cache: dict[tuple[str, str, str], tuple[str, float]] = {}


class PowerBiAuthError(Exception):
    pass


@dataclass
class EmbedConfig:
    embed_url: str
    access_token: str
    expiration: str


async def _fetch_aad_token(client_id: str, tenant_id: str, client_secret: str) -> dict:
    url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token"
    data = {
        "grant_type": "client_credentials",
        "client_id": client_id,
        "client_secret": client_secret,
        "scope": AAD_SCOPE,
    }
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(url, data=data)
    if response.status_code != 200:
        detail = response.json().get("error_description", response.text) if response.content else response.text
        raise PowerBiAuthError(f"Falha ao autenticar no Azure AD: {detail}")
    return response.json()


async def get_aad_token(client_id: str, tenant_id: str, client_secret: str) -> str:
    cache_key = (client_id, tenant_id, client_secret)
    cached = _token_cache.get(cache_key)
    if cached and cached[1] > time.time() + 60:
        return cached[0]

    payload = await _fetch_aad_token(client_id, tenant_id, client_secret)
    token = payload["access_token"]
    expires_at = time.time() + int(payload.get("expires_in", 3600))
    _token_cache[cache_key] = (token, expires_at)
    return token


async def test_connection(client_id: str, tenant_id: str, client_secret: str) -> tuple[bool, str]:
    try:
        await _fetch_aad_token(client_id, tenant_id, client_secret)
        return True, "Conexao estabelecida com sucesso."
    except PowerBiAuthError as exc:
        return False, str(exc)
    except httpx.HTTPError as exc:
        return False, f"Erro de rede ao contatar o Azure AD: {exc}"


async def get_embed_config(
    client_id: str,
    tenant_id: str,
    client_secret: str,
    workspace_id: str,
    report_id: str,
) -> EmbedConfig:
    token = await get_aad_token(client_id, tenant_id, client_secret)
    headers = {"Authorization": f"Bearer {token}"}
    report_url = f"{POWERBI_API_BASE}/groups/{workspace_id}/reports/{report_id}"

    async with httpx.AsyncClient(timeout=15) as client:
        report_response = await client.get(report_url, headers=headers)
        if report_response.status_code != 200:
            raise PowerBiAuthError(
                f"Falha ao buscar o relatorio no Power BI ({report_response.status_code}): "
                f"{report_response.text}"
            )
        report_data = report_response.json()

        token_response = await client.post(
            f"{report_url}/GenerateToken",
            headers={**headers, "Content-Type": "application/json"},
            json={"accessLevel": "View"},
        )
        if token_response.status_code != 200:
            raise PowerBiAuthError(
                f"Falha ao gerar o embed token ({token_response.status_code}): {token_response.text}"
            )
        token_data = token_response.json()

    return EmbedConfig(
        embed_url=report_data["embedUrl"],
        access_token=token_data["token"],
        expiration=token_data["expiration"],
    )
