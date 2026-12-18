\set ON_ERROR_STOP on

REVOKE ALL ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA analytics
    AUTHORIZATION foco_analytics_app;

ALTER ROLE foco_analytics_app
    IN DATABASE foco_analytics
    SET search_path TO analytics;

GRANT USAGE, CREATE ON SCHEMA analytics
    TO foco_analytics_app;

