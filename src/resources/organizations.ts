import { HttpClient } from '../http.js';
import { OrganizationBalance } from '../api-types.js';
import type { CurrentOrganization } from '../models/index.js';

export class OrganizationsResource {
  constructor(private http: HttpClient) {}

  /** Get the organization and default sender address IDs for this API token. */
  getCurrent(): Promise<CurrentOrganization> {
    return this.http.request('GET', '/organizations/me');
  }

  /** Get organization balance information. */
  getBalance(organizationId: string): Promise<OrganizationBalance> {
    return this.http.request('GET', `/organizations/${encodeURIComponent(organizationId)}/balance`, { keepEnvelope: true });
  }
}
