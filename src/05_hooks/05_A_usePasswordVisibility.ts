import { useState } from 'react';

export function usePasswordVisibility() {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return {
    isPasswordVisible,
    inputType: isPasswordVisible ? 'text' : 'password',
    togglePasswordVisibility: () => setIsPasswordVisible((value) => !value),
  };
}
