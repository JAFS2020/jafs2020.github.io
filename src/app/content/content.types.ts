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
  /** The system that a visitor should try first. */
  readonly flagship: { readonly label: string; readonly url: string };
}

/** A real mistake of the work with AI, and how it was found and prevented. */
export interface Lesson {
  readonly mistake: string;
  readonly foundBy: string;
  readonly now: string;
}

export interface Skill {
  readonly name: string;
  readonly proof: string;
  /** Planned skills look different, so nobody mistakes them for experience. */
  readonly planned?: true;
}

/** A published system, what it is made of today and what it would need to grow. */
export interface Blueprint {
  readonly system: string;
  readonly url: string;
  readonly moment: string;
  readonly choices: readonly { readonly technology: string; readonly reason: string }[];
  readonly next: string;
}

/** Clients are described by sector. Naming them would share details of their systems. */
export interface Job {
  readonly sector: string;
  readonly headline: string;
  readonly role: string;
  readonly company: string;
  readonly years: string;
}
