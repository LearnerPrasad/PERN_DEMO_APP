import type { RequestHandler } from 'express';
import {
    createUserWithEmailCheck,
    deleteUserById,
    getAllUsers,
    updateUserById,
    userEmailExistsForAnotherUser,
    recipientUserExists,
    getContactIdForShare,
    insertContactShareTable,
    getSharedContacts,
    getShareRecipients
} from './contacts.service';
import { ValidateUserFields, ValidateUserId } from './contacts.validation';

export const getUsers: RequestHandler = async (req, res) => {
    const queryParams = {
        searchTerm: req.query.searchTerm as string,
        sortOption: req.query.sortOption as string,
        limit: req.query.limit as string ?? '5',
        page: req.query.page as string ?? '1'
    };

    try {
        const result = await getAllUsers(req.userId, queryParams);
        res.status(200).json(result);
    } catch (err) {
        res.status(500).send('Internal Server Error');
    }
};

export const createUser: RequestHandler = async (req, res) => {
    const { name, email, city } = req.body ?? {};

    if (!ValidateUserFields({ name, email, city })) {
        return res.status(400).json({
            error: 'Name, email, and city are required',
        })
    };

    try {
        const result = await createUserWithEmailCheck({ name, email, city, userId: req.userId, });

        if (result.kind === 'email-exists') {
            return res.status(400).json({ error: 'Email already exists' });
        }

        return res.status(201).json(result.user);
    } catch (err) {
        return res.status(500).json({ error: 'Failed to create user' });
    }

}

export const editUser: RequestHandler = async (req, res) => {
    const { id, name, email, city } = req.body ?? {};

    if (!ValidateUserFields({ name, email, city })) {
        return res.status(400).json({
            error: 'Name, email, and city are required',
        })
    }

    if (!ValidateUserId(id)) {
        return res.status(400).json({
            error: "Invalid Id "
        })
    }
    try {
        const normalisedEmail = email.trim();
        if (await userEmailExistsForAnotherUser(normalisedEmail, id, req.userId)) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        const updatedUser = await updateUserById({
            id,
            name,
            email: normalisedEmail,
            city,
            userId: req.userId
        });

        if (!updatedUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        return res.json(updatedUser);
    } catch (err) {
        return res.status(500).json({ error: 'Failed to update user' });
    }
}

export const deleteUser: RequestHandler = async (req, res) => {
    const id = Number(req.params.id);
    if (!ValidateUserId(id)) {
        return res.status(400).json({
            error: "Invalid Id "
        })
    }
    try {
        const deleted = await deleteUserById(id, req.userId);
        if (!deleted) {
            return res.status(404).json({ error: 'User not found' })
        }

        return res.status(200).json({ message: 'User deleted successfully' })
    } catch (error) {
        return res.status(500).json({ error: "Failed   to delete  user" })
    }
}

// export const contact_share: RequestHandler = async (req, res) => {
//     const { contactId } = req.params;
//     const { recipientUserId } = req.body;
//     const userId = req.userId;

//     //verify whether recipient exists in users table
//     const userExists = await recipientUserExists(Number(recipientUserId));

//     if (!userExists) {
//         return res.status(404).send("recipient does not exists to share contact")
//     }

//     //get the contact using userId from middleware
//     const contactsId = await getContactIdForShare(Number(userId), contactId);

//     //insert into contact share table
//     const result = await insertContactShareTable(contactsId, Number(recipientUserId));

//     if (result) {
//         return res.status(201).json({ 'message': 'successful' })
//     }
// }

export const contact_share: RequestHandler = async (req, res) => {
    try {
        console.log(req.params)
        const contactId = Number(req.params.contactId);
        const recipientUserId = Number(req.body.recipientUserId);
        console.log({
            contactId,
            recipientUserId,
            contactIdIsInteger: Number.isInteger(contactId),
            recipientUserIdIsInteger: Number.isInteger(recipientUserId),
        });
        const userId = req.userId;

        // 1. Validate request parameters
        if (
            !Number.isInteger(contactId) ||
            contactId <= 0 ||
            !Number.isInteger(recipientUserId) ||
            recipientUserId <= 0
        ) {
            return res.status(400).json({
                message: 'Invalid contact ID or recipient user ID'
            });
        }

        // 2. Verify whether the recipient exists
        const userExists = await recipientUserExists(recipientUserId);

        if (!userExists) {
            return res.status(404).json({
                message: 'Recipient user not found'
            });
        }

        // 3. Verify that the contact belongs to the authenticated user
        const contactsId = await getContactIdForShare(userId, contactId);

        if (contactsId === null) {
            return res.status(404).json({
                message: 'Contact not found'
            });
        }

        // 4. Insert the sharing record
        const shareId = await insertContactShareTable(
            contactsId,
            recipientUserId
        );

        return res.status(201).json({
            message: 'Contact shared successfully',
            shareId
        });

    } catch (error) {
        // 5. Handle duplicate sharing
        return res.status(500).send("Internal server error");
    }
};

export const getContactShare: RequestHandler = async (req, res) => {
    try {
        // Get authenticated user ID from middleware
        const userId = req.userId;

        // Fetch shared contacts
        const sharedContacts = await getSharedContacts(userId);

        return res.status(200).json({
            message: 'Shared contacts retrieved successfully',
            data: sharedContacts,
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

export const getShareRecipientUsers: RequestHandler = async (req, res) => {
    try {
        const recipients = await getShareRecipients(req.userId);
        return res.status(200).json({ data: recipients });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Failed to load users to share with'
        });
    }
};
