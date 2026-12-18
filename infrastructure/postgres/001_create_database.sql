\set ON_ERROR_STOP on

CREATE ROLE foco_analytics_app
    WITH LOGIN
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOREPLICATION
    NOBYPASSRLS;

CREATE DATABASE foco_analytics
    OWNER datahub_admin
    ENCODING 'UTF8'
    TEMPLATE template0;

REVOKE ALL ON DATABASE foco_analytics FROM PUBLIC;

GRANT CONNECT ON DATABASE foco_analytics
    TO foco_analytics_app;

