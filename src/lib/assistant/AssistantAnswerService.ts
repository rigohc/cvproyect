import { assistantKnowledge, type AssistantEntry } from "../../data/portfolio";
import {
  technologyExperience,
  type TechnologyExperience,
} from "../../data/technologyExperience";

const DEFAULT_ANSWER =
  "Puedo contarte sobre mi experiencia en Andromeda, HEB/SISMEX, Magento, VTEX, mi stack o cómo contactarme. ¿Qué te interesa?";

export class AssistantAnswerService {
  constructor(private readonly knowledge: AssistantEntry[] = assistantKnowledge) {}

  findLocalAnswer(input: string): string {
    const technologyAnswer = this.findTechnologyAnswer(input);
    if (technologyAnswer) return technologyAnswer;

    const normalized = this.normalize(input);

    for (const entry of this.knowledge) {
      if (entry.keywords.some((keyword) => normalized.includes(this.normalize(keyword)))) {
        return entry.answer;
      }
    }

    return DEFAULT_ANSWER;
  }

  findTechnologyAnswer(input: string): string | null {
    const matches = this.findTechnologies(input);
    if (matches.length === 0) return null;

    if (matches.length === 1) {
      const technology = matches[0];
      return [
        `${technology.name}: ${technology.experience}. ${technology.summary}`,
        `Qué hice: ${technology.built}`,
        `Qué resolví: ${technology.solved}`,
        `Por qué se usó: ${technology.why}`,
        `Evidencia: ${technology.proof.join(" · ")}.`,
      ].join("\n\n");
    }

    return matches
      .slice(0, 3)
      .map(
        (technology) =>
          `${technology.name} — ${technology.experience}. ${technology.built} ` +
          `Qué resolví: ${technology.solved} ` +
          `Motivo de elección: ${technology.why}`,
      )
      .join("\n\n");
  }

  private findTechnologies(input: string): TechnologyExperience[] {
    const normalized = this.normalize(input);

    return technologyExperience
      .map((technology) => ({
        technology,
        position: Math.min(
          ...technology.aliases
            .map((alias) => this.aliasPosition(normalized, this.normalize(alias)))
            .filter((position) => position >= 0),
        ),
      }))
      .filter(({ position }) => Number.isFinite(position))
      .sort((a, b) => a.position - b.position)
      .map(({ technology }) => technology);
  }

  private aliasPosition(input: string, alias: string): number {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`).exec(input);
    return match?.index ?? -1;
  }

  private normalize(value: string): string {
    return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
  }
}

export const assistantAnswerService = new AssistantAnswerService();
