import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

// ============================================================================
// AUTH NAVIGATION BRIDGE COMPONENT
// ============================================================================
/**
 * React Router navigate fonksiyonunu AuthContext'e baglar
 * Bu sayede AuthContext icinden React Router kullanilabilir
 *
 * Bu component DashboardLayout ve AuthLayout icinde render edilmeli
 */

export function AuthNavigationBridge() {
  const navigate = useNavigate();
  const { setNavigate } = useAuth();

  useEffect(() => {
  
    setNavigate(navigate);
  }, [navigate, setNavigate]);

  // UI render etmez, sadece bridge gorevi gorur
  return null;
}

export default AuthNavigationBridge;
