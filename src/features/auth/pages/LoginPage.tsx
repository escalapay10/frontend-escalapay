import { Link } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { LoginForm } from '../components/LoginForm';

export default function LoginPage() {
  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Ingresá a tu billetera para ver tus saldos."
      footer={
        <>
          ¿No tenés cuenta?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
            Registrate
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
