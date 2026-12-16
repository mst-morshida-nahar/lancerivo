import Link from "next/link";
import { MarketplaceSearch } from "@/components/marketplace-search";

const skillCategories = [
  "Development & IT",
  "Design & Creative",
  "Writing & Translation",
  "Video & Animation",
  "Sales & Marketing",
  "Business Support",
];

export default function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-overline">YOUR TALENT. GLOBAL OPPORTUNITIES.</p>
            <h1>Make your next move <span>mean more.</span></h1>
            <p className="hero-description">Find meaningful projects, discover skilled people, or package what you do best into a service clients can book.</p>
            <MarketplaceSearch />
            <div className="hero-proof-line">
              <span className="proof-dot" aria-hidden="true"></span>
              <span>One marketplace. Two ways to work.</span>
            </div>
          </div>
          <div className="hero-art" role="img" aria-label="Illustration representing projects and services">
            <div className="art-ring art-ring-one"></div>
            <div className="art-ring art-ring-two"></div>
            <div className="art-orbit-label">WORK<br />WITHOUT<br />BORDERS</div>
            <div className="art-card art-card-top">
              <span className="art-card-index">01 / PROJECTS</span>
              <span className="art-card-title">Bring an idea<br />to life.</span>
              <span className="art-card-arrow">↗</span>
            </div>
            <div className="art-card art-card-bottom">
              <span className="art-card-index">02 / SERVICES</span>
              <span className="art-card-title">Make your skills<br />work for you.</span>
              <span className="art-card-arrow">↗</span>
            </div>
            <div className="art-spark art-spark-one">✳</div>
            <div className="art-spark art-spark-two">✳</div>
            <div className="art-coordinates">L / R<br />01 — 02</div>
          </div>
        </div>
        <div className="hero-bottom-rule container">
          <span>BUILT FOR INDEPENDENT TALENT</span>
          <span>MADE FOR AMBITIOUS TEAMS</span>
          <span>OPEN TO THE WORLD</span>
        </div>
      </section>

      <section className="ways-section section-space" id="ways-to-work">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <p className="section-kicker">TWO WAYS TO GET MOVING</p>
              <h2>Choose your way<br />to make progress.</h2>
            </div>
            <p className="section-intro">Whether you are hiring or building your independent career, start with the path that fits the work ahead.</p>
          </div>
          <div className="ways-grid">
            <Link className="way-panel way-panel-dark" href="/jobs">
              <div className="way-panel-top"><span>01</span><span>PROJECT MARKETPLACE ↗</span></div>
              <div className="way-panel-content">
                <h3>Find work<br />worth doing.</h3>
                <p>Explore project opportunities, understand the brief, and send a proposal that shows how you can help.</p>
              </div>
              <div className="way-panel-bottom"><span>EXPLORE JOBS</span><span className="round-arrow">↗</span></div>
            </Link>
            <Link className="way-panel way-panel-light" href="/gigs">
              <div className="way-panel-top"><span>02</span><span>FIXED-PRICE SERVICES ↗</span></div>
              <div className="way-panel-content">
                <h3>Turn your skills<br />into a service.</h3>
                <p>Discover clearly packaged services, compare what is included, and find the right expertise for your next task.</p>
              </div>
              <div className="way-panel-bottom"><span>EXPLORE SERVICES</span><span className="round-arrow">↗</span></div>
            </Link>
          </div>
        </div>
      </section>

      <section className="categories-section section-space">
        <div className="container categories-layout">
          <div className="categories-heading">
            <p className="section-kicker">SKILLS THAT MOVE WORK FORWARD</p>
            <h2>Find your corner<br />of the marketplace.</h2>
            <p>Start with a discipline. Narrow the search when you know what you need.</p>
            <Link className="text-link" href="/jobs">Browse all opportunities <span aria-hidden="true">→</span></Link>
          </div>
          <div className="category-list" aria-label="Marketplace categories">
            {skillCategories.map((category, index) => (
              <Link className="category-link" href={"/jobs?q=" + encodeURIComponent(category)} key={category}>
                <span className="category-number">0{index + 1}</span>
                <span>{category}</span>
                <span className="category-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section section-space" id="how-it-works">
        <div className="container">
          <div className="how-heading">
            <p className="section-kicker">CLEAR FROM THE FIRST STEP</p>
            <h2>Good work starts<br />with a clear next step.</h2>
          </div>
          <div className="how-steps">
            <article className="how-step">
              <span className="step-number">01</span>
              <h3>Find the right fit</h3>
              <p>Search project briefs or browse services that match the task, budget, and skills you have in mind.</p>
            </article>
            <article className="how-step">
              <span className="step-number">02</span>
              <h3>Agree on the work</h3>
              <p>Review the scope, talk through expectations, and make sure both sides understand the deliverable.</p>
            </article>
            <article className="how-step">
              <span className="step-number">03</span>
              <h3>Move it forward</h3>
              <p>Keep the project organized and the conversation focused as the work moves from brief to delivery.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="closing-section">
        <div className="container closing-inner">
          <div>
            <p className="section-kicker">THE NEXT MOVE IS YOURS</p>
            <h2>Make room for<br /><span>better work.</span></h2>
          </div>
          <div className="closing-action">
            <p>Explore a marketplace designed around projects and services—not one-size-fits-all work.</p>
            <Link className="button button-accent" href="/jobs">Explore LANCERIVO <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
