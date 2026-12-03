import { useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  Anchor,
  Button,
  Card,
  Radio,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';

type RecoveryChannel = 'email' | 'sms';

function messageFromError(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Could not submit the request. Please try again.';
  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return 'Could not submit the request. Please try again.';
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [schoolCode, setSchoolCode] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [channel, setChannel] = useState<RecoveryChannel>('email');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/auth/password-reset/request', {
        schoolCode: schoolCode.trim(),
        identifier: identifier.trim(),
        channel,
      });
      setSubmitted(true);
      if (channel === 'sms') {
        navigate('/reset-password', { state: { channel } });
      }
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
          <Title order={2} mt="xs">Reset your password</Title>
          <Text c="dimmed" mt={6} mb="xl">
            If the account matches, we’ll send recovery instructions to its registered contact.
          </Text>
          <form onSubmit={submit}>
            <TextInput
              label="School code"
              value={schoolCode}
              onChange={(event) => setSchoolCode(event.currentTarget.value.toUpperCase())}
              required
              maxLength={20}
              autoComplete="organization"
            />
            <TextInput
              label="Email, username, or mobile number"
              mt="md"
              value={identifier}
              onChange={(event) => setIdentifier(event.currentTarget.value)}
              required
              maxLength={254}
              autoComplete="username"
            />
            <Radio.Group
              label="Send recovery instructions by"
              mt="md"
              value={channel}
              onChange={(value) => setChannel(value as RecoveryChannel)}
            >
              <Stack mt="xs" gap="xs">
                <Radio value="email" label="Email reset link" />
                <Radio value="sms" label="SMS verification code" />
              </Stack>
            </Radio.Group>
            {submitted && (
              <Text c="green" size="sm" mt="md" role="status">
                If the details match an account, recovery instructions have been sent.
              </Text>
            )}
            {error && <Text c="red" size="sm" mt="md" role="alert">{error}</Text>}
            <Button
              fullWidth
              mt="xl"
              type="submit"
              loading={saving}
              disabled={!schoolCode.trim() || !identifier.trim()}
            >
              Send recovery instructions
            </Button>
          </form>
          <Text size="sm" ta="center" mt="lg">
            Remember your password?{' '}
            <Anchor component={Link} to="/login">Back to sign in</Anchor>
          </Text>
        </Card>
      </section>
    </main>
  );
}
