import pool from '../../config/db';

type UserFields = {
    name: string;
    email: string;
    city: string;
    userId: number
};

export const getAllUsers = async (
    userId: number,
    queryParams: {
        searchTerm?: string;
        sortOption?: string;
        limit: string;
        page: string
    }
) => {
    const { searchTerm, sortOption, limit, page } = queryParams ?? {};

    const sortOptions: Record<string, string> = {
        'name-asc': 'name ASC',
        'name-desc': 'name DESC',
        'email-asc': 'email ASC',
        'email-desc': 'email DESC',
        'city-asc': 'city ASC',
        'city-desc': 'city DESC',
        'newest': 'created_at DESC',
        'oldest': 'created_at ASC'
    };

    let query = `SELECT * FROM contacts WHERE user_id = $1`;
    const values: (string | number)[] = [userId];

    if (searchTerm?.trim()) {
        values.push(`%${searchTerm.trim()}%`);
        query += ` AND (name ILIKE $2 OR email ILIKE $2 OR city ILIKE $2)`;
    }


    if (sortOption && sortOptions[sortOption]) {
        query += ` ORDER BY ${sortOptions[sortOption]}`;
    }

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    const offset = (pageNumber - 1) * pageSize;

    values.push(pageSize);
    query += ` LIMIT $${values.length}`;

    values.push(offset);
    query += ` OFFSET $${values.length}`;


    let countResult;

    if (searchTerm?.trim()) {
        countResult = await pool.query(
            `SELECT COUNT(*) FROM contacts
         WHERE user_id = $1
         AND (name ILIKE $2 OR email ILIKE $2 OR city ILIKE $2)`,
            [userId, `%${searchTerm.trim()}%`]
        );
    } else {
        countResult = await pool.query(
            `SELECT COUNT(*) FROM contacts WHERE user_id = $1`,
            [userId]
        );
    }
    const result = await pool.query(query, values);
    return {
        data: result.rows,
        totalRecords: Number(countResult.rows[0].count)
    };
};
export const getUserExists = async (normalisedEmail: unknown) => {
    const result = await pool.query('SELECt email FROM contacts WHERE email = $1', [normalisedEmail]);
    return result.rows.length;
}
export const insertUser = async ({ name, email, city, userId }: UserFields) => {
    const result = await pool.query('INSERT INTO contacts(name, email, city,user_id) VALUES ($1, $2, $3,$4) RETURNING *', [name, email, city, userId]);
    return result.rows[0];
}

export const createUserWithEmailCheck = async (input: UserFields) => {
    const email = input.email.trim();

    if (await getUserExists(email)) {
        return { kind: 'email-exists' } as const;
    }

    const user = await insertUser({ ...input, email });
    return { kind: 'created', user } as const;
}

export const userEmailExistsForAnotherUser = async (email: string, id: number, userId: number) => {
    const result = await pool.query(
        'SELECT id FROM contacts WHERE email = $1 AND id <> $2 AND user_id = $3',
        [email, id, userId]
    );
    return result.rows.length > 0;
}

export const updateUserById = async ({ id, name, email, city, userId }: UserFields & { id: number }) => {
    const result = await pool.query(
        `UPDATE contacts
         SET name = $1, email = $2, city = $3
         WHERE id = $4 AND user_id = $5
         RETURNING *`,
        [name, email, city, id, userId]
    );
    return result.rows[0] ?? null;
}

export const deleteUserById = async (id: number, userId: number) => {
    const result = await pool.query(
        'DELETE FROM contacts WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId]
    );
    return result.rows.length > 0;
}


export const recipientUserExists = async (recipientUserId: number) => {
    const query = `
        SELECT id
        FROM users
        WHERE id = $1
    `;

    const result = await pool.query(query, [recipientUserId]);

    return result.rows.length > 0;
};

export const getShareRecipients = async (userId: number) => {
    const result = await pool.query(
        `SELECT id, name, email
         FROM users
         WHERE id <> $1
         ORDER BY name ASC`,
        [userId]
    );

    return result.rows;
};

export const getContactIdForShare = async (
    userId: number,
    contactId: number
) => {
    const query = `
        SELECT id
        FROM contacts
        WHERE user_id = $1 AND id = $2
    `;

    const result = await pool.query(query, [userId, contactId]);

    return result.rows.length > 0 ? result.rows[0].id : null;
};


export const insertContactShareTable = async (
    contactId: number,
    recipientUserId: number
) => {
    const query = `
        INSERT INTO public.contact_shares (contact_id, recipient_user_id)
        VALUES ($1, $2)
        RETURNING id
    `;

    const result = await pool.query(query, [contactId, recipientUserId]);

    return result.rows[0].id;
};

export const getSharedContacts = async (userId:number) => {
    const query = `
            SELECT
                c.id,
                c.name,
                c.email,
                c.city,
                c.user_id,
                cs.created_at AS shared_at
            FROM contacts c
            INNER JOIN contact_shares cs
                ON c.id = cs.contact_id
            WHERE cs.recipient_user_id = $1;
`

    const result = await pool.query(query, [userId])

    return result.rows
}
