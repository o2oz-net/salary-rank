import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { restoreResult, type SavedResult } from '../services/session';

export function useSavedResult(required = true) {
  const navigate = useNavigate();
  const [saved, setSaved] = useState<SavedResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void restoreResult().then((value) => {
      setSaved(value);
      setLoaded(true);
      if (!value && required) navigate('/submit', { replace: true });
    });
  }, [navigate, required]);

  return { saved, loaded };
}
