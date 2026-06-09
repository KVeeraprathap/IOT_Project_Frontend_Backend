export interface LoginFormValues {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface FloatingMetric {
  label: string;
  value: string;
  detail?: string;
  tone: 'blue' | 'green';
}
