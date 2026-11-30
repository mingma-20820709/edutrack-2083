import { useState } from 'react';
import {
  Button,
  Card,
  Checkbox,
  Group,
  PasswordInput,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconSchool } from '@tabler/icons-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(identifier, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="login-brand-inner">
          <div className="brand-mark brand-mark-large"><IconSchool size={30} /></div>
          <Title order={1}>EduTrack</Title>
          <Text mt="sm">School student assessment and performance management</Text>
          <div className="login-visual">
            <div className="visual-card visual-card-one">
              <span>Active students</span><strong>1,248</strong>
            </div>
            <div className="visual-card visual-card-two">
              <span>Attendance</span><strong>96%</strong>
            </div>
          </div>
        </div>
      </section>
      <section className="login-form-wrap">
        <Card className="login-card" radius="lg" withBorder>
          <Title order={2}>Welcome back</Title>
          <Text c="dimmed" mt={6} mb="xl">Sign in to your EduTrack account</Text>
          <form onSubmit={submit}>
            <TextInput
              label="Email or username"
              placeholder="you@school.edu"
              value={identifier}
              onChange={(event) => setIdentifier(event.currentTarget.value)}
              required
              size="md"
            />
            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              required
              size="md"
              mt="md"
            />
            <Group justify="space-between" mt="md">
              <Checkbox label="Remember me" />
              <Text size="sm" c="blue">Forgot password?</Text>
            </Group>
            {error && <Text c="red" size="sm" mt="md">{error}</Text>}
            <Button fullWidth size="md" mt="xl" type="submit" loading={loading}>
              Sign in
            </Button>
          </form>
        </Card>
      </section>
    </main>
  );
}
