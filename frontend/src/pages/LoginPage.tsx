import { useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  Button,
  Anchor,
  Card,
  Checkbox,
  Group,
  PasswordInput,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconSchool } from '@tabler/icons-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';
import { getRoleHomePath } from '../lib/authRoutes';

export function LoginPage() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registrationState = location.state as { schoolCode?: string; message?: string } | null;
  const [schoolCode, setSchoolCode] = useState(registrationState?.schoolCode || '');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (authLoading) {
    return <main className="login-page"><Text m="auto">Checking your session…</Text></main>;
  }
  if (user) {
    return <Navigate to={user.mustChangePassword ? '/change-password' : getRoleHomePath(user.role)} replace />;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedInUser = await login(schoolCode.trim(), identifier.trim(), password, rememberMe);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(
        loggedInUser.mustChangePassword
          ? '/change-password'
          : from || getRoleHomePath(loggedInUser.role),
        { replace: true },
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const message: unknown = err.response?.data?.message;
        setError(Array.isArray(message) ? message.join(', ') : typeof message === 'string' ? message : 'Unable to sign in');
      } else {
        setError('Unable to sign in. Please try again.');
      }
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
          <Text c="dimmed" mt={6} mb="xl">Sign in to your EduTrack school account</Text>
          <form onSubmit={submit}>
            <TextInput
              label="School code"
              placeholder="e.g. EDUTRACK"
              value={schoolCode}
              onChange={(event) => setSchoolCode(event.currentTarget.value.toUpperCase())}
              required
              maxLength={20}
              size="md"
            />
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
              minLength={8}
              maxLength={72}
              size="md"
              mt="md"
            />
            <Group justify="space-between" mt="md">
              <Checkbox
                label="Remember me on this device"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.currentTarget.checked)}
              />
              <Anchor component={Link} to="/forgot-password" size="sm">
                Forgot password?
              </Anchor>
            </Group>
            {typeof registrationState?.message === 'string' && (
              <Text c="green" size="sm" mt="md" role="status">
                {registrationState.message}
              </Text>
            )}
            {error && <Text c="red" size="sm" mt="md">{error}</Text>}
            <Button fullWidth size="md" mt="xl" type="submit" loading={loading}>
              Sign in
            </Button>
          </form>
          <Text size="sm" ta="center" mt="lg">
            Registering a new school?{' '}
            <Anchor component={Link} to="/register-school">
              Create a school account
            </Anchor>
          </Text>
        </Card>
      </section>
    </main>
  );
}
