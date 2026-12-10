CREATE TABLE IF NOT EXISTS public.bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name text NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 1 AND 120),
    email text NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 254),
    phone text NOT NULL CHECK (char_length(trim(phone)) BETWEEN 7 AND 30),
    service_address text NOT NULL CHECK (char_length(trim(service_address)) BETWEEN 5 AND 500),
    service text NOT NULL CHECK (service IN ('Residential Cleaning', 'Commercial Cleaning')),
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT bookings_positive_duration CHECK (ends_at > starts_at),
    CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
        tstzrange(starts_at, ends_at, '[)') WITH &&
    )
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name text NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 1 AND 120),
    email text NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 254),
    message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now()
);
