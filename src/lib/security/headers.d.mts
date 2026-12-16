export interface SecurityHeader {
  key: string;
  value: string;
}

export function getSecurityHeaders(): SecurityHeader[];
