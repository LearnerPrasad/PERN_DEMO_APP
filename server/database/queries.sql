--Get Shared Contacts
SELECT
    c.id,
    c.name,
    c.email,
    c.city,
    cs.created_at AS shared_at
FROM contacts c
INNER JOIN contact_shares cs
    ON c.id = cs.contact_id
WHERE cs.recipient_user_id = 1;