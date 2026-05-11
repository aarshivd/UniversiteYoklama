import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';



export function AuthNavigationBridge() {
  const navigate = useNavigate();
  const { setNavigate } = useAuth();

  useEffect(() => {
  
    setNavigate(navigate);
  }, [navigate, setNavigate]);

  return null;
}

export default AuthNavigationBridge;

