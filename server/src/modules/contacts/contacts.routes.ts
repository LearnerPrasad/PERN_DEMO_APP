import { Router } from 'express';
import { getUsers, createUser, editUser, deleteUser, contact_share,getContactShare, getShareRecipientUsers } from './contacts.controller';
import authMiddleware from '.././auth/auth.middleware';

const router = Router();

router.get("/test", (req, res) => {
    res.send("Backend is running");
});

//Read
router.get('/getContactsData', authMiddleware, getUsers);

//Create
router.post('/postContactData', authMiddleware, createUser)

//update
router.put('/putContactData', authMiddleware, editUser)

//Delete
router.delete('/deleteContactData/:id', authMiddleware, deleteUser);

//Contact_Share_Post
router.post('/contacts/:contactId/share', authMiddleware, contact_share);

//Contact_Share_Get
router.get('/contacts/getContactsShare',authMiddleware,getContactShare);

// Users available as share recipients
router.get('/contacts/shareRecipients', authMiddleware, getShareRecipientUsers);

export default router;