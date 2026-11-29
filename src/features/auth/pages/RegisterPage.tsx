import { Link } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { RegisterForm } from '../components/RegisterForm';

export default function RegisterPage() {
  return (
    <AuthShell
      title="Crear cuenta"
      subtitle="Empezá a gestionar tu dinero en USD, EUR y ARS."
      footer={
        <>
          ¿Ya tenés cuenta?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Iniciá sesión
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
