import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { BobbingDots } from "../amicro/bobbing-dots";
import { FadeUp } from "../amicro/fade-up";
import { technologyExperienceById } from "../../data/technologyExperience";
import "./TechConstellation.css";

export interface TechItem {
  id: string;
  name: string;
  slug: string;
  color: string;
  category: string;
}

interface TechConstellationProps {
  technologies: TechItem[];
  compact?: boolean;
}

function polarPosition(index: number, total: number, radius: number, center: number) {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return {
    x: Number((center + Math.cos(angle) * radius).toFixed(4)),
    y: Number((center + Math.sin(angle) * radius).toFixed(4)),
  };
}

export default function TechConstellation({ technologies, compact = false }: TechConstellationProps) {
  const [active, setActive] = useState<string>(technologies[0]?.id ?? "");
  const size = compact ? 340 : 520;
  const center = size / 2;
  const outerRadius = compact ? 125 : 200;
  const innerRadius = compact ? 82 : 130;

  const nodes = useMemo(
    () =>
      technologies.map((tech, index) => {
        const outer = index % 2 === 0;
        const ringIndex = Math.floor(index / 2);
        const ringTotal = outer ? Math.ceil(technologies.length / 2) : Math.floor(technologies.length / 2);

        return {
          ...tech,
          ...polarPosition(ringIndex, ringTotal, outer ? outerRadius : innerRadius, center),
        };
      }),
    [center, innerRadius, outerRadius, technologies],
  );

  const activeTechnology = technologies.find((technology) => technology.id === active) ?? technologies[0];
  const activeExperience = activeTechnology ? technologyExperienceById.get(activeTechnology.id) : undefined;

  const connections = useMemo(() => {
    const pairs: Array<{ from: (typeof nodes)[0]; to: (typeof nodes)[0]; id: string }> = [];
    for (let i = 0; i < nodes.length; i++) {
      const next = nodes[(i + 1) % nodes.length];
      pairs.push({ from: nodes[i], to: next, id: `${nodes[i].id}-${next.id}` });
      if (i % 3 === 0) {
        const jump = nodes[(i + 4) % nodes.length];
        pairs.push({ from: nodes[i], to: jump, id: `${nodes[i].id}-${jump.id}-jump` });
      }
    }
    return pairs;
  }, [nodes]);

  const askAboutTechnology = () => {
    if (!activeExperience) return;

    window.dispatchEvent(
      new CustomEvent("portfolio:ask-assistant", {
        detail: {
          question: `¿Cuánto tiempo llevas usando ${activeExperience.name} y qué resolviste con esta tecnología?`,
        },
      }),
    );
  };

  return (
    <FadeUp className="tech-constellation">
      <div className="tech-panel">
        <div className="tech-panel-header">
          <BobbingDots />
          <span>Stack en constante evolución · {technologies.length} tecnologías</span>
        </div>

        <div className="tech-explorer">
          <div className={`tech-canvas-wrap ${compact ? "tech-canvas-wrap--compact" : "tech-canvas-wrap--full"}`}>
            <svg viewBox={`0 0 ${size} ${size}`} className="tech-canvas" aria-hidden="true">
              <circle cx={center} cy={center} r={outerRadius} className="tech-orbit" />
              <circle cx={center} cy={center} r={innerRadius} className="tech-orbit tech-orbit--inner" />
              {connections.map((connection, connectionIndex) => (
                <g key={connection.id}>
                  <line
                    x1={connection.from.x}
                    y1={connection.from.y}
                    x2={connection.to.x}
                    y2={connection.to.y}
                    className="tech-line"
                  />
                  <motion.circle
                    r="3"
                    fill="var(--accent)"
                    initial={{ opacity: 0 }}
                    animate={{
                      cx: [connection.from.x, connection.to.x],
                      cy: [connection.from.y, connection.to.y],
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      duration: 3.2,
                      repeat: Infinity,
                      ease: "linear",
                      delay: (connectionIndex * 0.37) % 2,
                    }}
                  />
                </g>
              ))}
            </svg>

            <div className="tech-nodes" aria-label="Selecciona una tecnología">
              {nodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`tech-node ${active === node.id ? "is-active" : ""}`}
                  style={{ left: `${(node.x / size) * 100}%`, top: `${(node.y / size) * 100}%` }}
                  onClick={() => setActive(node.id)}
                  onFocus={() => setActive(node.id)}
                  aria-label={`Ver experiencia con ${node.name}`}
                  aria-pressed={active === node.id}
                >
                  <span className="tech-node-glow" style={{ background: `${node.color}33` }} />
                  <img
                    src={`https://cdn.simpleicons.org/${node.slug}/${node.color.replace("#", "")}`}
                    alt=""
                    width={22}
                    height={22}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="tech-node-fallback">{node.name.slice(0, 2)}</span>
                </button>
              ))}
            </div>
          </div>

          {activeExperience ? (
            <aside className="tech-detail" aria-live="polite">
              <span className="tech-detail__evidence">
                {activeExperience.evidence === "project" ? "Experiencia verificable" : "Conocimiento declarado"}
              </span>
              <h3 id="tech-detail-title">{activeExperience.name}</h3>
              <p className="tech-detail__experience">{activeExperience.experience}</p>

              <dl className="tech-detail__facts">
                <div>
                  <dt>Qué construí</dt>
                  <dd>{activeExperience.built}</dd>
                </div>
                <div>
                  <dt>Qué resolví</dt>
                  <dd>{activeExperience.solved}</dd>
                </div>
                <div>
                  <dt>Por qué esta tecnología</dt>
                  <dd>{activeExperience.why}</dd>
                </div>
              </dl>

              <div className="tech-detail__proof" aria-label="Experiencia relacionada">
                {activeExperience.proof.map((item) => <span key={item}>{item}</span>)}
              </div>

              <button type="button" className="tech-detail__ask" onClick={askAboutTechnology}>
                Preguntar al asistente <span aria-hidden="true">→</span>
              </button>
            </aside>
          ) : null}
        </div>

        <div className="tech-legend" aria-label="Leyenda de tecnologías">
          {technologies.map((tech) => (
            <button
              key={tech.id}
              type="button"
              className={`tech-chip ${active === tech.id ? "is-active" : ""}`}
              onClick={() => setActive(tech.id)}
              aria-pressed={active === tech.id}
            >
              {tech.name}
            </button>
          ))}
        </div>
      </div>
    </FadeUp>
  );
}
