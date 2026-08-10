export interface Profile { name: string; role: string; oneLiner: string; now: string[]; location: string; email: string; }
export interface Project { slug: string; title: string; org: string; role: string; period: string; summary: string; impact: string[]; stack: string[]; href?: string; }
export interface Pursuit { slug: string; title: string; kind: 'make' | 'move' | 'read' | 'listen' | 'collect'; blurb: string; weight: 1 | 2 | 3; href?: string; image?: ImageRef; }
export interface MindNode { slug: string; title: string; kind: 'idea' | 'tool' | 'habit' | 'question'; body: string; connections: string[]; x: number; y: number; }
export interface ContactLink { label: string; href: string; kind: 'social' | 'code' | 'doc'; }
export interface ImageRef { url: string; alt: string; width: number; height: number; lqip?: string; }
