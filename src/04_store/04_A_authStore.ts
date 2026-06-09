import type { LoginFormValues } from '../02_types/02_A_auth';

let lastLogin: LoginFormValues | null = null;

export const authStore = {
  setLastLogin(values: LoginFormValues) {
    lastLogin = values;
  },
  getLastLogin() {
    return lastLogin;
  },
};
