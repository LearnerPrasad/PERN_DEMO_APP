import { useState } from 'react';
import { readApiResponse } from '../api';

type UserTypes = {
  id: number;
  name: string;
  email: string;
  city: string;
};

type ShareRecipient = {
  id: number;
  name: string;
  email: string;
};

type RoutesProps = {
  onEditUser: (user: UserTypes) => void;
  onDeleteUser: (user: UserTypes) => void;
  onError: (message: string) => void;
  result: UserTypes[];
  error: string;
  isLoading: boolean;
  onLoadingChange: (loading: boolean) => void;
};

export default function UserList({
  onEditUser,
  onDeleteUser,
  result,
  error,
  isLoading,
  onError,
}: RoutesProps) {
  const [shareMessage, setShareMessage] = useState('');
  const [shareContact, setShareContact] = useState<UserTypes | null>(null);
  const [shareRecipients, setShareRecipients] = useState<ShareRecipient[]>([]);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState('');
  const [selectedRecipientId, setSelectedRecipientId] = useState('');

  const openShareDialog = async (contact: UserTypes) => {
    setShareMessage('');
    setShareError('');
    setShareContact(contact);
    setShareRecipients([]);
    setSelectedRecipientId('');
    setIsLoadingRecipients(true);

    try {
      const token = localStorage.getItem('athzToken');
      const response = await fetch(
        'http://localhost:3000/prasad/contacts/shareRecipients',
        { headers: { authorization: `Bearer ${token}` } }
      );
      const { data } = await readApiResponse<{ data: ShareRecipient[] }>(response);

      if (!Array.isArray(data)) {
        throw new Error('Invalid users response');
      }

      setShareRecipients(data);
    } catch (requestError) {
      setShareError(
        requestError instanceof Error
          ? requestError.message
          : 'Failed to load users to share with'
      );
    } finally {
      setIsLoadingRecipients(false);
    }
  };

  const shareWithRecipient = async (recipientUserId: number) => {
    if (!shareContact || !Number.isInteger(recipientUserId) || recipientUserId <= 0) {
      return;
    }

    setIsSharing(true);
    setShareError('');

    try {
      const token = localStorage.getItem('athzToken');
      const response = await fetch(
        `http://localhost:3000/prasad/contacts/${shareContact.id}/share`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ recipientUserId }),
        }
      );
      await readApiResponse<{ message: string }>(response);
      setShareMessage(`${shareContact.name} was shared successfully.`);
      setShareContact(null);
    } catch (requestError) {
      setSelectedRecipientId('');
      setShareError(
        requestError instanceof Error
          ? requestError.message
          : 'Failed to share contact'
      );
    } finally {
      setIsSharing(false);
    }
  };

  const handleDeleteUser = (user: UserTypes) => {
    onError('');
    const token = localStorage.getItem('athzToken');

    fetch(`http://localhost:3000/prasad/deleteContactData/${user.id}`, {
      method: 'DELETE',
      headers: {
        'content-type': 'application-json',
        authorization: `Bearer ${token}`,
      }
    })
      .then((response) => {
        if (!response.ok) {
          return response.json().then((body) => {
            throw new Error(body.error || `Delete failed: ${response.status}`);
          });
        }

        onDeleteUser(user);
      })
      .catch((requestError) =>
        onError(
          requestError instanceof Error
            ? requestError.message
            : 'Failed to delete user'
        )
      );
  };

  if (isLoading) {
    return (
      <div className="table-message" role="status">
        Loading contacts...
      </div>
    );
  }

  if (result.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">♧</div>
        <h3>No contacts yet</h3>
        <p>Add your first contact using the form above.</p>
        {error && <p className="error-text" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="user-list-container">
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      {shareMessage && (
        <p className="share-success" role="status">
          {shareMessage}
        </p>
      )}

      <table className="contacts-table">
        <thead>
          <tr>
            <th scope="col">S.No</th>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">City</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>

        <tbody>
          {result.map((user, index) => (
            <tr key={user.id}>
              <td>{index + 1}</td>
              <td className="contact-name-cell">{user.name}</td>
              <td>{user.email}</td>
              <td>{user.city}</td>
              <td>
                <div className="row-actions">
                  <button
                    type="button"
                    className="share-button"
                    disabled={isLoading || isLoadingRecipients || isSharing}
                    onClick={() => openShareDialog(user)}
                  >
                    Share
                  </button>
                  <button
                    type="button"
                    className="edit-button"
                    disabled={isLoading}
                    onClick={() => onEditUser(user)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="delete-button"
                    disabled={isLoading}
                    onClick={() => handleDeleteUser(user)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {shareContact && (
        <div className="share-dialog-backdrop">
          <section
            className="share-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-dialog-title"
          >
            <div className="share-dialog-heading">
              <h2 id="share-dialog-title">Share contact</h2>
              <button
                type="button"
                className="share-dialog-close"
                aria-label="Close"
                disabled={isSharing}
                onClick={() => setShareContact(null)}
              >
                ×
              </button>
            </div>
            <p>
              Choose a user to share <strong>{shareContact.name}</strong> with.
            </p>
            {isLoadingRecipients ? (
              <p role="status">Loading users...</p>
            ) : shareRecipients.length === 0 ? (
              <p>No other users are available.</p>
            ) : (
              <select
                className="share-recipient-select"
                value={selectedRecipientId}
                aria-label="Select a user"
                disabled={isSharing}
                onChange={(event) => {
                  setSelectedRecipientId(event.target.value);
                  if (event.target.value) {
                    void shareWithRecipient(Number(event.target.value));
                  }
                }}
              >
                <option value="" disabled>
                  Select a user
                </option>
                {shareRecipients.map((recipient) => (
                  <option key={recipient.id} value={recipient.id}>
                    {recipient.name} ({recipient.email})
                  </option>
                ))}
              </select>
            )}
            {isSharing && <p role="status">Sharing contact...</p>}
            {shareError && (
              <p className="error-text" role="alert">
                {shareError}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
