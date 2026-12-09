create table public.bookings (
    id uuid primary key default gen_random_uuid(),
    customer_name text not null check (char_length(trim(customer_name)) between 1 and 120),
    email text not null check (char_length(trim(email)) between 3 and 254),
    phone text not null check (char_length(trim(phone)) between 7 and 30),
    service_address text not null check (char_length(trim(service_address)) between 5 and 500),
    service text not null check (service in ('Residential Cleaning', 'Commercial Cleaning')),
    starts_at timestamptz not null,
    ends_at timestamptz not null,
    created_at timestamptz not null default now(),
    constraint bookings_positive_duration check (ends_at > starts_at),
    constraint bookings_no_overlap exclude using gist (
        tstzrange(starts_at, ends_at, '[)') with &&
    )
);

alter table public.bookings enable row level security;
revoke all on table public.bookings from anon, authenticated;

create view public.owner_appointments as
select
    starts_at at time zone 'America/New_York' as starts_at_eastern,
    ends_at at time zone 'America/New_York' as ends_at_eastern,
    service,
    customer_name,
    email,
    phone,
    service_address,
    created_at
from public.bookings
order by starts_at;

revoke all on public.owner_appointments from anon, authenticated;

create or replace function public.get_available_times(p_date date)
returns table(start_time time)
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
    with candidate_slots as (
        select (p_date + make_time(hour, 0, 0)) at time zone 'America/New_York' as starts_at
        from generate_series(8, 17) as slots(hour)
    )
    select (candidate.starts_at at time zone 'America/New_York')::time
    from candidate_slots as candidate
    where p_date >= (now() at time zone 'America/New_York')::date
      and candidate.starts_at > now()
      and not exists (
          select 1
          from public.bookings as booking
          where tstzrange(booking.starts_at, booking.ends_at, '[)')
              && tstzrange(candidate.starts_at, candidate.starts_at + interval '4 hours', '[)')
      )
    order by candidate.starts_at;
$$;

create or replace function public.book_appointment(
    p_name text,
    p_email text,
    p_phone text,
    p_address text,
    p_service text,
    p_date date,
    p_start_time time
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
    appointment_start timestamptz;
    booking_id uuid;
begin
    if p_name is null or char_length(trim(p_name)) not between 1 and 120
       or p_email is null or char_length(trim(p_email)) not between 3 and 254
       or p_phone is null or char_length(trim(p_phone)) not between 7 and 30
       or p_address is null or char_length(trim(p_address)) not between 5 and 500
       or p_service is null or p_service not in ('Residential Cleaning', 'Commercial Cleaning')
       or p_date is null
       or p_start_time is null or p_start_time not in (
           time '08:00', time '09:00', time '10:00', time '11:00', time '12:00',
           time '13:00', time '14:00', time '15:00', time '16:00', time '17:00'
       )
    then
        raise exception 'Invalid appointment details.';
    end if;

    appointment_start := (p_date + p_start_time) at time zone 'America/New_York';
    if appointment_start <= now() then
        raise exception 'Choose a future appointment time.';
    end if;

    insert into public.bookings (
        customer_name,
        email,
        phone,
        service_address,
        service,
        starts_at,
        ends_at
    )
    values (
        trim(p_name),
        trim(p_email),
        trim(p_phone),
        trim(p_address),
        p_service,
        appointment_start,
        appointment_start + interval '4 hours'
    )
    returning id into booking_id;

    return booking_id;
end;
$$;

revoke all on function public.get_available_times(date) from public;
revoke all on function public.book_appointment(text, text, text, text, text, date, time) from public;
grant execute on function public.get_available_times(date) to anon, authenticated;
grant execute on function public.book_appointment(text, text, text, text, text, date, time) to anon, authenticated;
