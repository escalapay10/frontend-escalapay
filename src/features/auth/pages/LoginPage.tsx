import { Link } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { LoginForm } from '../components/LoginForm';

export default function LoginPage() {
  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Ingresá tus datos para ver tus saldos."
      footer={
        <>
          ¿No tenés cuenta?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Registrate
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
