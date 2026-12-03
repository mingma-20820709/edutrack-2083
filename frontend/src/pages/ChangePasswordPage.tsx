import { useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  Button,
  Card,
  Group,
  PasswordInput,
  Text,
  Title,
} from '@mantine/core';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

export function ChangePasswordPage() {
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api.patch('/users/change-password', { currentPassword, newPassword });
      clearSession();
      navigate('/login', {
        replace: true,
        state: { message: 'Password changed. Sign in with your new password.' },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const message: unknown = err.response?.data?.message;
        setError(Array.isArray(message) ? message.join(', ') : typeof message === 'string' ? message : 'Could not change your password.');
      } else {
        setError('Could not change your password. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-form-wrap" style={{ gridColumn: '1 / -1' }}>
        <Card className="login-card" radius="lg" withBorder>
          <Text c="dimmed" size="sm">Account security</Text>
          <Title order={2} mt="xs">Change your password</Title>
          <Text c="dimmed" mt={6} mb="xl">
            {location.state?.required
              ? 'Your account was issued a temporary password. Set a new password to continue.'
              : 'Enter your current password and choose a new one.'}
          </Text>
          <form onSubmit={submit}>
            <PasswordInput
              label="Current password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.currentTarget.value)}
              required
              minLength={8}
              maxLength={72}
              autoComplete="current-password"
            />
            <PasswordInput
              label="New password"
              mt="md"
              value={newPassword}
              onChange={(event) => setNewPassword(event.currentTarget.value)}
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
            />
            <PasswordInput
              label="Confirm new password"
              mt="md"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.currentTarget.value)}
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
            />
            {error && <Text c="red" size="sm" mt="md" role="alert">{error}</Text>}
            <Group justify="flex-end" mt="xl">
              <Button
                type="submit"
                loading={saving}
                disabled={
                  currentPassword.length < 8
                  || newPassword.length < 8
                  || newPassword === currentPassword
                  || newPassword !== confirmPassword
                }
              >
                Update password
              </Button>
            </Group>
          </form>
        </Card>
      </section>
    </main>
  );
}
