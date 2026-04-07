import { NextRequest, NextResponse } from 'next/server'

/** Returns true if the request carries a valid admin password header. */
export function isAdmin(req: NextRequest): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD
  if (!adminPassword) return false
  return req.headers.get('x-admin-password') === adminPassword
}

/** Returns a 401 response for missing/wrong admin password. */
export function adminRequired(): NextResponse {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

/** Returns true if the x-customer-token header matches the stored token. */
export function isValidCustomerToken(req: NextRequest, storedToken: string): boolean {
  return req.headers.get('x-customer-token') === storedToken
}

/** Returns a 403 response for invalid customer token. */
export function tokenRequired(): NextResponse {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
