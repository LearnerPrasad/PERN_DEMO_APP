import {
    getAllUsers,
    createUserWithEmailCheck,
    userEmailExistsForAnotherUser,
    updateUserById,
    deleteUserById
} from '../../../src/modules/contacts/contacts.service';
import { ValidateUserFields, ValidateUserId } from '../../../src/modules/contacts/contacts.validation'
import pool from '../../../src/config/db';

jest.mock('../../../src/config/db', () => ({
    __esModule: true,
    default: {
        query: jest.fn()
    }
}));

describe('getAllUsers', () => {
    it('should return all contacts', async () => {

        const queryParams = {
            searchTerm: '',
            sortOption: '',
            limit: '5',
            page: '1'
        };

        const mockedQuery = pool.query as jest.Mock;

        // First DB call: COUNT query
        mockedQuery.mockResolvedValueOnce({
            rows: [{ count: '100' }]
        });


        mockedQuery.mockResolvedValueOnce({
            rows: [
                {
                    id: 1,
                    name: 'Test User',
                    email: 'test@example.com',
                    city: 'Tuni'
                }
            ]
        });


        const result = await getAllUsers(1, queryParams);
        expect(result).toEqual({
            data: [
                {
                    id: 1,
                    name: 'Test User',
                    email: 'test@example.com',
                    city: 'Tuni'
                }
            ],
            totalRecords: 100
        });
        expect(mockedQuery).toHaveBeenCalledTimes(2);
    });
});

describe('ValidateCreateUser', () => {
    test('should return true when all fields are present', () => {
        const userInputs = {
            name: "test",
            email: "test@gmail.com",
            city: "test"
        };

        const result = ValidateUserFields(userInputs);
        expect(result).toBe(true);

    });
    test('should return false when required fields are missing', () => {
        const userInputs = {
            name: "test",
            email: "test@gmail",
            city: ""
        };

        const result = ValidateUserFields(userInputs);
        expect(result).toBe(false);
    });
    test('should create user when email does not exists', async () => {
        const mockedQuery = pool.query as jest.Mock;
        const user = {
            name: "test",
            email: "test@gmail",
            city: "test"
        };
        mockedQuery
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({
                rows: [{
                    id: 1,
                    name: 'test',
                    email: 'test@gmail.com',
                    city: 'test'
                }]
            });
        const result = await createUserWithEmailCheck(user)
        expect(result).toEqual({
            kind: 'created',
            user: {
                id: 1,
                name: 'test',
                email: 'test@gmail.com',
                city: 'test'
            }
        });

    });
    test('should reject when email already exists ', async () => {
        const mockedQuery = pool.query as jest.Mock;
        mockedQuery.mockResolvedValue({
            rows: [{
                id: 1,
                name: 'Test User',
                email: 'test@example.com',
                city: 'Tuni'
            }]
        })

        const result = await createUserWithEmailCheck({
            name: 'Test User',
            email: 'test@example.com',
            city: 'Tuni',
            userId:6
        })
        expect(result).toEqual({ kind: 'email-exists' })
    })
})

describe('validateEditUser', () => {
    // it('')//re-use test present in create for inputs validation
    it('should reject, if id is invalid', () => {
        //no db interference here
        //no api call
        //nothing to mock
        const id = -1;
        const result = ValidateUserId(id);
        expect(result).toBe(false)
    })
    it('should reject ,if email exists for another user', async () => {
        const mockedQuery = pool.query as jest.Mock;
        mockedQuery.mockResolvedValue({
            rows: [
                {
                    id: 2
                }
            ]
        })
        const id = 1;
        const userId = 5;
        const email = 'test@gmail.com'
        const result = await userEmailExistsForAnotherUser(email, id, userId);
        expect(result).toBe(true)
    })
    it('should update user', async () => {
        const mockedQuery = pool.query as jest.Mock;
        mockedQuery.mockResolvedValue({
            rows: [
                {
                    id: 1,
                    name: 'Test User',
                    email: 'test@example.com',
                    city: 'Tuni'
                }
            ]
        })
        const { id, name, email, city } = { id: 1, name: 'test', email: 'test@gmail.com', city: 'test' }
        const userId = 6;
        const result = await updateUserById({ id, name, email, city,userId});
        expect(result).toEqual({
            id: 1,
            name: 'Test User',
            email: 'test@example.com',
            city: 'Tuni'
        })
    })
    it('should return null if user does not exist', async () => {
        const mockedQuery = pool.query as jest.Mock;

        mockedQuery.mockResolvedValue({
            rows: []
        });

        const result = await updateUserById({
            id: 1,
            name: 'Updated User',
            email: 'updated@gmail.com',
            city: 'Hyderabad',
            userId: 1
        });

        expect(result).toBeNull();
    });

})

describe("deleteUser", () => {
    it("should reject false ,if id doesnot exists", async () => {
        const mockedQuery = pool.query as jest.Mock;
        mockedQuery.mockResolvedValue({
            rows: []
        });
        const id = 1;
        const userId =8;
        const result = await deleteUserById(id,userId);
        expect(result).toBe(false)
    })
})