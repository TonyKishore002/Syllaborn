import { useContext } from 'react';
import { SyllabornContext } from './SyllabornContext';

export function useSyllaborn() {
  const context = useContext(SyllabornContext);
  if (!context) {
    throw new Error('useSyllaborn must be used within a SyllabornProvider');
  }
  return context;
}
