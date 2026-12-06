CREATE OR REPLACE FUNCTION comprehensive_audit()
RETURNS TRIGGER AS $$
BEGIN

    IF TG_OP = 'INSERT' THEN

        INSERT INTO audit_log (
            table_name,
            operation,
            record_id,
            new_values,
            changed_by
        )
        VALUES (
            TG_TABLE_NAME,
            TG_OP,
            NEW.author_id,
            to_jsonb(NEW),
            current_user
        );

        RETURN NEW;

    ELSIF TG_OP = 'UPDATE' THEN

        INSERT INTO audit_log (
            table_name,
            operation,
            record_id,
            old_values,
            new_values,
            changed_by
        )
        VALUES (
            TG_TABLE_NAME,
            TG_OP,
            NEW.author_id,
            to_jsonb(OLD),
            to_jsonb(NEW),
            current_user
        );

        RETURN NEW;

    ELSIF TG_OP = 'DELETE' THEN

        INSERT INTO audit_log (
            table_name,
            operation,
            record_id,
            old_values,
            changed_by
        )
        VALUES (
            TG_TABLE_NAME,
            TG_OP,
            OLD.author_id,
            to_jsonb(OLD),
            current_user
        );

        RETURN OLD;

    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_comprehensive_audit
AFTER INSERT OR UPDATE OR DELETE ON authors
FOR EACH ROW
EXECUTE FUNCTION comprehensive_audit();