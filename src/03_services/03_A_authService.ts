import type { LoginFormValues } from '../02_types/02_A_auth';

export async function login(values: LoginFormValues) {
  await new Promise((resolve) => window.setTimeout(resolve, 500));

  return {
    user: {
      email: values.email,
      rememberMe: values.rememberMe,
    },
  };
}
