import { useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  Anchor,
  Button,
  Card,
  PasswordInput,
  Text,
  Title,
} from '@mantine/core';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../lib/api';

function messageFromError(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Could not reset the password. Request a new recovery code and try again.';
  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return 'Could not reset the password. Request a new recovery code and try again.';
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const recoveryChannel = (location.state as { channel?: string } | null)?.channel;
  const isSms = recoveryChannel === 'sms';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/auth/password-reset/complete', { token: token.trim(), newPassword });
      navigate('/login', {
        replace: true,
        state: { message: 'Password reset successfully. Sign in with your new password.' },
      });
    } catch (requestError: unknown) {
      setError(messageFromError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-form-wrap" style={{ gridColumn: '1 / -1' }}>
        <Card className="login-card" radius="lg" withBorder>
          <Text c="dimmed" size="sm">Account recovery</Text>
          <Title order={2} mt="xs">Choose a new password</Title>
          <Text c="dimmed" mt={6} mb="xl">
            {isSms
              ? 'Enter the one-time code sent to your mobile number.'
              : 'Use the secure link sent to your email address.'}
          </Text>
          <form onSubmit={submit}>
            <PasswordInput
              label={isSms ? 'SMS verification code' : 'Email reset token'}
              value={token}
              onChange={(event) => setToken(event.currentTarget.value)}
              required
              autoComplete="one-time-code"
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
            <Button
              fullWidth
              mt="xl"
              type="submit"
              loading={saving}
              disabled={
                !token.trim()
                || newPassword.length < 8
                || newPassword !== confirmPassword
              }
            >
              Reset password
            </Button>
          </form>
          <Text size="sm" ta="center" mt="lg">
            Recovery expired?{' '}
            <Anchor component={Link} to="/forgot-password">Request another link or code</Anchor>
          </Text>
        </Card>
      </section>
    </main>
  );
}
