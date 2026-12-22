export interface Profile {
  readonly name: string;
  readonly role: string;
  readonly motto: string;
  readonly location: string;
  readonly email: string;
  readonly linkedInUrl: string;
  /** Set it to show the GitHub link. */
  readonly githubUser: string | null;
  readonly repository: string;
}

export interface Skill {
  readonly name: string;
  readonly proof: string;
  /** Planned skills look different, so nobody mistakes them for experience. */
  readonly planned?: true;
}

export interface Blueprint {
  readonly system: string;
  readonly pattern: string;
  readonly choices: readonly { readonly technology: string; readonly reason: string }[];
}

/** Clients are described by sector. Naming them would share details of their systems. */
export interface Job {
  readonly sector: string;
  readonly headline: string;
  readonly role: string;
  readonly company: string;
  readonly years: string;
}
