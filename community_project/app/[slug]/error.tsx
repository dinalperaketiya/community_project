"use client";
import Link from "next/link";
export default function ContentError({reset}:{reset:()=>void}){return <section className="wrap cms-unavailable"><h1>Library information is temporarily unavailable</h1><p>Please try again, or contact the Main Library for assistance.</p><button className="button primary" onClick={reset}>Try again</button> <Link className="button secondary" href="/contact">Contact the library</Link></section>}
