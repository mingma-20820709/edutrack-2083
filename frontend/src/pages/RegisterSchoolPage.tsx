import { useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  Anchor,
  Button,
  Card,
  PasswordInput,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';

interface SchoolRegistrationResponse {
  school: {
    name: string;
    code: string;
  };
}

function messageFromError(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Could not register the school. Please try again.';
  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return 'Could not register the school. Please try again.';
}

export function RegisterSchoolPage() {
  const navigate = useNavigate();
  const [schoolName, setSchoolName] = useState('');
  const [administratorName, setAdministratorName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const usernameValid =
    !username.trim()
    || (/^[a-zA-Z0-9._-]+$/.test(username.trim()) && username.trim().length >= 3);
  const phoneValid =
    !phoneNumber.trim()
    || /^\+[1-9]\d{7,14}$/.test(phoneNumber.trim());
  const formValid =
    schoolName.trim().length >= 2
    && administratorName.trim().length >= 2
    && emailValid
    && usernameValid
    && phoneValid
    && password.length >= 12
    && password === confirmPassword;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!formValid) {
      if (!emailValid) {
        setError('Enter a valid administrator email.');
      } else if (!usernameValid) {
        setError('Username must be at least 3 characters and use only letters, numbers, dots, underscores, or hyphens.');
      } else if (!phoneValid) {
        setError('Enter the mobile number in international format, for example +9779812345678.');
      } else if (password.length < 12) {
        setError('Password must be at least 12 characters.');
      } else if (password !== confirmPassword) {
        setError('The passwords do not match.');
      } else {
        setError('Complete all required fields before registering.');
      }
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post<SchoolRegistrationResponse>('/schools/register', {
        schoolName: schoolName.trim(),
        administratorName: administratorName.trim(),
        email: email.trim(),
        username: username.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        password,
      });
      navigate('/login', {
        replace: true,
        state: {
          schoolCode: data.school.code,
          message: `School created. Save this school code for sign-in: ${data.school.code}`,
        },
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
          <Text c="dimmed" size="sm">New school onboarding</Text>
          <Title order={2} mt="xs">Register your school</Title>
          <Text c="dimmed" mt={6} mb="xl">
            Create a school workspace and its first administrator account.
          </Text>
          <form onSubmit={submit}>
            <TextInput
              label="School name"
              value={schoolName}
              onChange={(event) => setSchoolName(event.currentTarget.value)}
              required
              maxLength={120}
            />
            <TextInput
              label="Administrator name"
              mt="md"
              value={administratorName}
              onChange={(event) => setAdministratorName(event.currentTarget.value)}
              required
              maxLength={100}
            />
            <TextInput
              label="Administrator email"
              type="email"
              mt="md"
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
              required
              maxLength={254}
              autoComplete="email"
            />
            <TextInput
              label="Administrator username (optional)"
              mt="md"
              value={username}
              onChange={(event) => setUsername(event.currentTarget.value)}
              maxLength={30}
              autoComplete="username"
            />
            <TextInput
              label="Mobile number (for SMS password recovery)"
              mt="md"
              placeholder="+977..."
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.currentTarget.value)}
              maxLength={16}
              autoComplete="tel"
            />
            <PasswordInput
              label="Password"
              mt="md"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
            />
            <PasswordInput
              label="Confirm password"
              mt="md"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.currentTarget.value)}
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
            />
            {error && <Text c="red" size="sm" mt="md" role="alert">{error}</Text>}
            <Button
              fullWidth
              mt="xl"
              type="submit"
              loading={saving}
              disabled={!formValid}
            >
              Create school
            </Button>
          </form>
          <Text size="sm" ta="center" mt="lg">
            Already have a school code?{' '}
            <Anchor component={Link} to="/login">Sign in</Anchor>
          </Text>
        </Card>
      </section>
    </main>
  );
}
