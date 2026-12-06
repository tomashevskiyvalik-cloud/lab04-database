CREATE OR REPLACE FUNCTION validate_author()
RETURNS TRIGGER AS $$
BEGIN
    
    IF NEW.first_name IS NULL
       OR TRIM(NEW.first_name) = '' THEN

        RAISE EXCEPTION
        'Author first name cannot be empty';

    END IF;

    IF NEW.last_name IS NULL
       OR TRIM(NEW.last_name) = '' THEN

        RAISE EXCEPTION
        'Author last name cannot be empty';

    END IF;

    IF NEW.country IS NULL
       OR TRIM(NEW.country) = '' THEN

        RAISE EXCEPTION
        'Author country cannot be empty';

    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_author
BEFORE INSERT OR UPDATE ON authors
FOR EACH ROW
EXECUTE FUNCTION validate_author();