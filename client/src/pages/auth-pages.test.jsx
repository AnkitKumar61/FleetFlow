import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi, describe, expect, it } from 'vitest';
import { LoginPage, RegisterPage } from './auth-pages.jsx';

const login = vi.fn();
const register = vi.fn();
vi.mock('../context/auth-context.jsx', () => ({ useAuth: () => ({ user: null, login, register }) }));
vi.mock('../components/phone-verification-fields.jsx', () => ({
  PhoneVerificationFields: ({ onPhoneChange, onVerified }) =>
    <button type="button" onClick={() => {
      onPhoneChange('+919876543210');
      onVerified('a'.repeat(64));
    }}>Verify phone</button>
}));

afterEach(() => {
  cleanup();
  login.mockReset();
  register.mockReset();
});

describe('login workflow', () => {
  it('submits the demo credentials', async () => {
    render(<MemoryRouter><LoginPage/></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(login).toHaveBeenCalledWith({ email: 'admin@fleetflow.demo', password: 'Demo1234' });
  });
});

describe('registration workflow', () => {
  async function fillRegistration(password) {
    const user = userEvent.setup();
    render(<MemoryRouter><RegisterPage/></MemoryRouter>);
    await user.type(screen.getByLabelText('Full name'), 'Example Customer');
    await user.click(screen.getByRole('button', { name: 'Verify phone' }));
    await user.type(screen.getByLabelText('Email address'), 'customer@example.com');
    await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Create customer account' }));
  }

  it('rejects a password missing an uppercase letter before calling the API', async () => {
    await fillRegistration('password123');
    expect(register).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('including an uppercase letter and a number');
  });

  it('rejects a password missing a number before calling the API', async () => {
    await fillRegistration('PasswordOnly');
    expect(register).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('including an uppercase letter and a number');
  });

  it('submits a valid registration', async () => {
    await fillRegistration('Password123');
    expect(register).toHaveBeenCalledWith({
      name: 'Example Customer',
      email: 'customer@example.com',
      phone: '+919876543210',
      phoneVerificationToken: 'a'.repeat(64),
      password: 'Password123'
    });
  });

  it('displays the backend field validation message', async () => {
    register.mockRejectedValueOnce({ response: { data: { error: {
      code: 'VALIDATION_ERROR', message: 'Request validation failed',
      details: { fieldErrors: { phoneVerificationToken: ['Phone verification is required'] } }
    } } } });
    await fillRegistration('Password123');
    expect(await screen.findByRole('alert')).toHaveTextContent('Phone verification: Phone verification is required');
  });
});
