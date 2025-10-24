"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";

type PlayerRole = "GK" | "DEF" | "MID" | "FWD";
type Footedness = "Right" | "Left" | "Both";

interface FormationLine {
  role: PlayerRole;
  count: number;
  label: string;
}

interface FormationTemplate {
  name: string;
  description: string;
  shape: string;
  lines: FormationLine[];
  strengths: string[];
}

interface FormationSlot {
  id: string;
  role: PlayerRole;
  label: string;
  lineIndex: number;
  indexWithinLine: number;
  totalInLine: number;
}

interface PitchSlot extends FormationSlot {
  position: {
    x: number;
    y: number;
  };
}

interface Player {
  id: string;
  name: string;
  role: PlayerRole;
  number: number;
  rating: number;
  nationality: string;
  foot: Footedness;
  archetype: string;
  slotId?: string;
}

interface TeamDetails {
  name: string;
  coach: string;
  stadium: string;
  philosophy: string;
  motto: string;
  colors: string;
  accent: string;
}

interface NewPlayerForm {
  name: string;
  role: PlayerRole;
  number: number;
  rating: number;
  nationality: string;
  foot: Footedness;
  archetype: string;
}

const roleDisplayNames: Record<PlayerRole, string> = {
  GK: "Goalkeeper",
  DEF: "Defender",
  MID: "Midfielder",
  FWD: "Forward",
};

const footOptions: Footedness[] = ["Right", "Left", "Both"];

const formationTemplates = {
  "4-3-3": {
    name: "4-3-3",
    description: "Control the middle with dynamic wide play and a proactive press.",
    shape: "4 defenders, 3 midfielders, 3 forwards",
    lines: [
      { role: "GK", count: 1, label: "Goalkeeper" },
      { role: "DEF", count: 4, label: "Back Line" },
      { role: "MID", count: 3, label: "Midfield Trio" },
      { role: "FWD", count: 3, label: "Front Three" },
    ],
    strengths: [
      "Wide overloads stretch opposing defenses",
      "Balanced coverage for counter-pressing",
      "Multiple passing lanes into the box",
    ],
  },
  "4-2-3-1": {
    name: "4-2-3-1",
    description: "Dominate possession with a double pivot and creative attacking mids.",
    shape: "4 defenders, 2 holding mids, 3 attackers, 1 striker",
    lines: [
      { role: "GK", count: 1, label: "Goalkeeper" },
      { role: "DEF", count: 4, label: "Defensive Line" },
      { role: "MID", count: 2, label: "Double Pivot" },
      { role: "MID", count: 3, label: "Attacking Midfield" },
      { role: "FWD", count: 1, label: "Striker" },
    ],
    strengths: [
      "Stable defensive shield in transition",
      "Central overload for intricate play",
      "Attacking midfield triangle unlocks low blocks",
    ],
  },
  "3-5-2": {
    name: "3-5-2",
    description: "Wingbacks provide width while twin strikers stretch back lines.",
    shape: "3 center-backs, 5 midfielders, 2 forwards",
    lines: [
      { role: "GK", count: 1, label: "Goalkeeper" },
      { role: "DEF", count: 3, label: "Back Three" },
      { role: "MID", count: 5, label: "Midfield Engine" },
      { role: "FWD", count: 2, label: "Strike Partnership" },
    ],
    strengths: [
      "Wingbacks stretch the pitch on both sides",
      "Allows a true box midfield",
      "Ideal for teams with two elite forwards",
    ],
  },
  "4-4-2": {
    name: "4-4-2",
    description: "Classic balance with banks of four and two complementary forwards.",
    shape: "4 defenders, 4 midfielders, 2 forwards",
    lines: [
      { role: "GK", count: 1, label: "Goalkeeper" },
      { role: "DEF", count: 4, label: "Defensive Unit" },
      { role: "MID", count: 4, label: "Midfield Line" },
      { role: "FWD", count: 2, label: "Forward Pair" },
    ],
    strengths: [
      "Compact shape defends half-spaces",
      "Two strikers keep center-backs busy",
      "Simple structure for quick transitions",
    ],
  },
  "5-2-3": {
    name: "5-2-3",
    description: "Resilient back line with explosive front three in transition.",
    shape: "5 defenders, 2 midfielders, 3 forwards",
    lines: [
      { role: "GK", count: 1, label: "Goalkeeper" },
      { role: "DEF", count: 5, label: "Defensive Wall" },
      { role: "MID", count: 2, label: "Midfield Core" },
      { role: "FWD", count: 3, label: "Attacking Trident" },
    ],
    strengths: [
      "Wingbacks lock down the flanks",
      "Solid platform for counter-attacks",
      "Front three remain high and dangerous",
    ],
  },
} satisfies Record<string, FormationTemplate>;

type FormationKey = keyof typeof formationTemplates;

const createId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;

const buildFormationSlots = (formationKey: FormationKey): FormationSlot[] => {
  const template = formationTemplates[formationKey];
  const slots: FormationSlot[] = [];

  template.lines.forEach((line, lineIndex) => {
    for (let index = 0; index < line.count; index += 1) {
      const labelSuffix = line.count > 1 ? ` ${index + 1}` : "";
      slots.push({
        id: `${formationKey}-${line.role}-${lineIndex}-${index}`,
        role: line.role,
        label: `${line.label}${labelSuffix}`,
        lineIndex,
        indexWithinLine: index,
        totalInLine: line.count,
      });
    }
  });

  return slots;
};

const buildPitchLayout = (slots: FormationSlot[]): PitchSlot[] => {
  const totalLines =
    slots.reduce((max, slot) => Math.max(max, slot.lineIndex), 0) + 1;

  return slots.map((slot) => {
    const verticalStep = totalLines > 1 ? 70 / (totalLines - 1) : 0;
    const rawY = 85 - slot.lineIndex * verticalStep;
    const clampedY = Math.max(12, Math.min(88, rawY));
    const horizontalStep =
      slot.totalInLine > 1 ? 70 / (slot.totalInLine - 1) : 0;
    const rawX =
      slot.totalInLine > 1
        ? 15 + slot.indexWithinLine * horizontalStep
        : 50;
    const clampedX = Math.max(12, Math.min(88, rawX));

    return {
      ...slot,
      position: {
        x: clampedX,
        y: clampedY,
      },
    };
  });
};

const seededPlayers: Array<Omit<Player, "id" | "slotId">> = [
  {
    name: "Lucas Hartmann",
    role: "GK",
    number: 1,
    rating: 88,
    nationality: "Germany",
    foot: "Right",
    archetype: "Sweeper Keeper",
  },
  {
    name: "Miguel Ortega",
    role: "DEF",
    number: 2,
    rating: 86,
    nationality: "Spain",
    foot: "Right",
    archetype: "Inverted Fullback",
  },
  {
    name: "Noah Sinclair",
    role: "DEF",
    number: 4,
    rating: 89,
    nationality: "England",
    foot: "Right",
    archetype: "Ball Playing Stopper",
  },
  {
    name: "Felix Romano",
    role: "DEF",
    number: 5,
    rating: 87,
    nationality: "Italy",
    foot: "Left",
    archetype: "Sweeper Centre Back",
  },
  {
    name: "Thiago Mendes",
    role: "DEF",
    number: 3,
    rating: 85,
    nationality: "Brazil",
    foot: "Left",
    archetype: "Attacking Wingback",
  },
  {
    name: "Ethan Watanabe",
    role: "MID",
    number: 6,
    rating: 90,
    nationality: "Japan",
    foot: "Right",
    archetype: "Regista",
  },
  {
    name: "Santiago Flores",
    role: "MID",
    number: 8,
    rating: 88,
    nationality: "Argentina",
    foot: "Left",
    archetype: "Box To Box Engine",
  },
  {
    name: "Aksel Lund",
    role: "MID",
    number: 10,
    rating: 87,
    nationality: "Norway",
    foot: "Both",
    archetype: "Creative Playmaker",
  },
  {
    name: "Kaoru Sato",
    role: "FWD",
    number: 11,
    rating: 91,
    nationality: "Japan",
    foot: "Right",
    archetype: "Inside Forward",
  },
  {
    name: "Julian Nkosi",
    role: "FWD",
    number: 9,
    rating: 92,
    nationality: "South Africa",
    foot: "Both",
    archetype: "Complete Striker",
  },
  {
    name: "Matteo Silva",
    role: "FWD",
    number: 7,
    rating: 90,
    nationality: "Portugal",
    foot: "Left",
    archetype: "Wide Playmaker",
  },
  {
    name: "Rami Haddad",
    role: "GK",
    number: 12,
    rating: 81,
    nationality: "Morocco",
    foot: "Right",
    archetype: "Shot Stopper",
  },
  {
    name: "Oliver Quinn",
    role: "DEF",
    number: 14,
    rating: 83,
    nationality: "Ireland",
    foot: "Right",
    archetype: "Aerial Specialist",
  },
  {
    name: "Isak Petrovic",
    role: "DEF",
    number: 18,
    rating: 84,
    nationality: "Serbia",
    foot: "Left",
    archetype: "Shut Down Defender",
  },
  {
    name: "Harvey Cole",
    role: "MID",
    number: 16,
    rating: 84,
    nationality: "United States",
    foot: "Right",
    archetype: "Pressing Midfielder",
  },
  {
    name: "Leo Navarro",
    role: "MID",
    number: 21,
    rating: 83,
    nationality: "Mexico",
    foot: "Left",
    archetype: "Utility Midfielder",
  },
  {
    name: "Trent Wallace",
    role: "FWD",
    number: 19,
    rating: 85,
    nationality: "Australia",
    foot: "Right",
    archetype: "Poacher",
  },
  {
    name: "Andre Costa",
    role: "FWD",
    number: 23,
    rating: 84,
    nationality: "Brazil",
    foot: "Left",
    archetype: "Target Forward",
  },
];

const seedPlayers = (slots: FormationSlot[]): Player[] => {
  const players: Player[] = seededPlayers.map((player) => ({
    ...player,
    id: createId(),
    slotId: undefined,
  }));

  const assignedIds = new Set<string>();

  slots.forEach((slot) => {
    const candidateIndex = players.findIndex(
      (candidate) =>
        candidate.role === slot.role && !assignedIds.has(candidate.id),
    );

    if (candidateIndex >= 0) {
      const candidate = players[candidateIndex];
      players[candidateIndex] = {
        ...candidate,
        slotId: slot.id,
      };
      assignedIds.add(candidate.id);
    }
  });

  return players;
};

const defaultTeam: TeamDetails = {
  name: "Agentic United",
  coach: "Taylor Reed",
  stadium: "Signal Prime Park",
  philosophy:
    "High press positional play with vertical switches to isolate wide threats.",
  motto: "Fearless. Fluid. Ruthless.",
  colors: "#047857",
  accent: "#facc15",
};

const defaultNewPlayer: NewPlayerForm = {
  name: "",
  role: "DEF",
  number: 30,
  rating: 75,
  nationality: "",
  foot: "Right",
  archetype: "",
};

const baseFormation = "4-3-3" as FormationKey;
const baseSlots = buildFormationSlots(baseFormation);
const initialPlayers = seedPlayers(baseSlots);

export default function Home() {
  const [teamDetails, setTeamDetails] = useState<TeamDetails>(defaultTeam);
  const [formationKey, setFormationKey] = useState<FormationKey>(baseFormation);
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [newPlayerForm, setNewPlayerForm] =
    useState<NewPlayerForm>(defaultNewPlayer);

  const slots = useMemo(
    () => buildFormationSlots(formationKey),
    [formationKey],
  );
  const pitchSlots = useMemo(() => buildPitchLayout(slots), [slots]);


  const assignedPlayers = useMemo(
    () => players.filter((player) => Boolean(player.slotId)),
    [players],
  );

  const benchPlayers = useMemo(
    () => players.filter((player) => !player.slotId),
    [players],
  );

  const totalSlots = slots.length || 1;
  const averageRating = assignedPlayers.length
    ? Math.round(
        (assignedPlayers.reduce((sum, player) => sum + player.rating, 0) /
          assignedPlayers.length) *
          10,
      ) / 10
    : 0;

  const chemistry = Math.min(
    100,
    Math.round(
      averageRating * 0.6 +
        (assignedPlayers.length / totalSlots) * 25 +
        benchPlayers.length * 1.5,
    ),
  );

  const roleCoverage = assignedPlayers.reduce<Record<PlayerRole, number>>(
    (accumulator, player) => {
      accumulator[player.role] += 1;
      return accumulator;
    },
    {
      GK: 0,
      DEF: 0,
      MID: 0,
      FWD: 0,
    },
  );

  const totalRoleSlots = slots.reduce<Record<PlayerRole, number>>(
    (accumulator, slot) => {
      accumulator[slot.role] += 1;
      return accumulator;
    },
    {
      GK: 0,
      DEF: 0,
      MID: 0,
      FWD: 0,
    },
  );

  const benchByRole = benchPlayers.reduce(
    (accumulator, player) => {
      if (!accumulator[player.role]) {
        accumulator[player.role] = [];
      }
      accumulator[player.role]!.push(player);
      return accumulator;
    },
    {} as Partial<Record<PlayerRole, Player[]>>,
  );

  const handleTeamDetailChange = <Key extends keyof TeamDetails>(
    key: Key,
    value: TeamDetails[Key],
  ) => {
    setTeamDetails((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleFormationChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextFormation = event.target.value as FormationKey;
    const nextSlots = buildFormationSlots(nextFormation);
    const validSlotIds = new Set(nextSlots.map((slot) => slot.id));

    setFormationKey(nextFormation);
    setPlayers((previous) =>
      previous.map((player) =>
        player.slotId && !validSlotIds.has(player.slotId)
          ? { ...player, slotId: undefined }
          : player,
      ),
    );
  };

  const handleAssign = (slotId: string, playerId: string) => {
    setPlayers((previous) =>
      previous.map((player) => {
        if (player.id === playerId) {
          return { ...player, slotId };
        }

        if (player.slotId === slotId) {
          return { ...player, slotId: undefined };
        }

        return player;
      }),
    );
  };

  const handleUnassign = (slotId: string) => {
    setPlayers((previous) =>
      previous.map((player) =>
        player.slotId === slotId ? { ...player, slotId: undefined } : player,
      ),
    );
  };

  const handleAddPlayer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!newPlayerForm.name.trim() || !newPlayerForm.nationality.trim()) {
      return;
    }

    const clampedRating = Math.min(99, Math.max(40, newPlayerForm.rating));

    setPlayers((previous) => [
      ...previous,
      {
        ...newPlayerForm,
        rating: clampedRating,
        archetype:
          newPlayerForm.archetype.trim() ||
          `${roleDisplayNames[newPlayerForm.role]} Specialist`,
        id: createId(),
      },
    ]);

    setNewPlayerForm((current) => ({
      ...defaultNewPlayer,
      number: current.number + 1,
    }));
  };

  const handleRemovePlayer = (playerId: string) => {
    setPlayers((previous) =>
      previous
        .map((player) =>
          player.id === playerId ? { ...player, slotId: undefined } : player,
        )
        .filter((player) => player.id !== playerId),
    );
  };

  const teamGradient = {
    background: `linear-gradient(140deg, ${teamDetails.colors}, ${teamDetails.accent})`,
  } as const;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 pb-16 text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <header className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl shadow-emerald-500/20">
          <div className="relative overflow-hidden rounded-3xl p-8" style={teamGradient}>
            <div className="absolute inset-0 bg-black/35" />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end">
              <div className="flex-1">
                <span className="text-xs uppercase tracking-[0.6em] text-white/70">
                  Dream XI Planner
                </span>
                <input
                  className="mt-2 w-full bg-transparent text-4xl font-black tracking-tight text-white outline-none placeholder:text-white/70 sm:text-5xl"
                  value={teamDetails.name}
                  onChange={(event) =>
                    handleTeamDetailChange("name", event.target.value)
                  }
                  placeholder="Name your football club"
                />
                <input
                  className="mt-4 w-full rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-medium text-white outline-none placeholder:text-white/70 focus:ring-2 focus:ring-white/60"
                  value={teamDetails.motto}
                  onChange={(event) =>
                    handleTeamDetailChange("motto", event.target.value)
                  }
                  placeholder="Club motto"
                />
              </div>
              <div className="grid flex-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-widest text-white/60">
                    Head Coach
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {teamDetails.coach}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-widest text-white/60">
                    Home Ground
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {teamDetails.stadium}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-widest text-white/60">
                    Formation
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {formationTemplates[formationKey].name}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-widest text-white/60">
                    Chemistry Index
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {chemistry}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="grid gap-8 xl:grid-cols-[1.2fr_1.8fr]">
          <div className="flex flex-col gap-8">
            <section className="rounded-3xl border border-emerald-500/20 bg-white/5 p-6 shadow-lg shadow-emerald-500/15 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">Team DNA</h2>
              <p className="mt-1 text-sm text-emerald-100/80">
                Define the identity behind your badge. Tune philosophy, backroom
                details, and the colors your players fight for.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                    Head Coach
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-900/40 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                    value={teamDetails.coach}
                    onChange={(event) =>
                      handleTeamDetailChange("coach", event.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                    Stadium
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-900/40 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                    value={teamDetails.stadium}
                    onChange={(event) =>
                      handleTeamDetailChange("stadium", event.target.value)
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                    Tactical Philosophy
                  </label>
                  <textarea
                    className="mt-1 h-28 w-full rounded-2xl border border-emerald-500/30 bg-emerald-900/40 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                    value={teamDetails.philosophy}
                    onChange={(event) =>
                      handleTeamDetailChange("philosophy", event.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                    Primary Color
                  </label>
                  <div className="mt-1 flex items-center gap-3">
                    <input
                      type="color"
                      className="h-12 w-12 cursor-pointer rounded-xl border border-emerald-500/40 bg-transparent"
                      value={teamDetails.colors}
                      onChange={(event) =>
                        handleTeamDetailChange("colors", event.target.value)
                      }
                    />
                    <span className="rounded-xl border border-emerald-500/30 bg-emerald-900/40 px-3 py-2 text-xs font-medium text-emerald-50">
                      {teamDetails.colors.toUpperCase()}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                    Accent Color
                  </label>
                  <div className="mt-1 flex items-center gap-3">
                    <input
                      type="color"
                      className="h-12 w-12 cursor-pointer rounded-xl border border-emerald-500/40 bg-transparent"
                      value={teamDetails.accent}
                      onChange={(event) =>
                        handleTeamDetailChange("accent", event.target.value)
                      }
                    />
                    <span className="rounded-xl border border-emerald-500/30 bg-emerald-900/40 px-3 py-2 text-xs font-medium text-emerald-50">
                      {teamDetails.accent.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-emerald-500/20 bg-white/5 p-6 shadow-lg shadow-emerald-500/15 backdrop-blur">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Formation And Match Model
                  </h2>
                  <p className="mt-1 text-sm text-emerald-100/80">
                    Switch structures on the fly and instantly visualize how your
                    squad adapts.
                  </p>
                </div>
                <select
                  className="w-full rounded-2xl border border-emerald-500/30 bg-emerald-900/50 px-4 py-3 text-sm font-medium text-emerald-100 outline-none focus:ring-2 focus:ring-amber-300 sm:w-52"
                  value={formationKey}
                  onChange={handleFormationChange}
                >
                  {Object.entries(formationTemplates).map(([key, formation]) => (
                    <option key={key} value={key}>
                      {formation.name} - {formation.shape}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-900/30 p-5">
                <p className="text-sm text-emerald-100/80">
                  {formationTemplates[formationKey].description}
                </p>
                <ul className="mt-4 space-y-2 text-sm text-emerald-100/70">
                  {formationTemplates[formationKey].strengths.map((point) => (
                    <li key={point} className="flex items-center gap-2">
                      <span className="inline-flex h-2 w-2 rounded-full bg-amber-300" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="rounded-3xl border border-emerald-500/20 bg-white/5 p-6 shadow-lg shadow-emerald-500/15 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">Starting Eleven</h2>
              <p className="mt-1 text-sm text-emerald-100/80">
                Assign the right profiles to every channel on the pitch. Ratings,
                footedness, and archetypes help you balance the squad.
              </p>
              <div className="mt-6 space-y-4">
                {slots.map((slot) => {
                  const assignedPlayer = players.find(
                    (player) => player.slotId === slot.id,
                  );
                  const eligiblePlayers = players
                    .filter(
                      (player) =>
                        player.role === slot.role &&
                        (player.slotId === undefined || player.slotId === slot.id),
                    )
                    .sort((first, second) => second.rating - first.rating);

                  const lineLabel =
                    formationTemplates[formationKey].lines[slot.lineIndex].label;

                  return (
                    <div
                      key={slot.id}
                      className="flex flex-col gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-900/30 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex flex-1 items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-900/60 text-sm font-semibold text-emerald-100">
                          {slot.role}
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-widest text-emerald-100/60">
                            {lineLabel}
                          </p>
                          <p className="text-base font-semibold text-white">
                            {assignedPlayer ? assignedPlayer.name : slot.label}
                          </p>
                          {assignedPlayer ? (
                            <p className="text-xs text-emerald-100/80">
                              #{assignedPlayer.number} - {assignedPlayer.nationality} -
                              OVR {assignedPlayer.rating} - {assignedPlayer.archetype}
                            </p>
                          ) : (
                            <p className="text-xs text-emerald-100/60">
                              No player assigned yet
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-3 sm:w-64">
                        <select
                          className="w-full rounded-full border border-emerald-500/30 bg-emerald-950/70 px-4 py-2 text-sm text-emerald-100 outline-none focus:ring-2 focus:ring-amber-300"
                          value={assignedPlayer?.id ?? ""}
                          onChange={(event) => {
                            const value = event.target.value;
                            if (!value) {
                              handleUnassign(slot.id);
                              return;
                            }
                            handleAssign(slot.id, value);
                          }}
                        >
                          <option value="">
                            {assignedPlayer ? "Remove from eleven" : "Select player"}
                          </option>
                          {eligiblePlayers.map((candidate) => (
                            <option key={candidate.id} value={candidate.id}>
                              #{candidate.number} {candidate.name} - OVR {candidate.rating}
                            </option>
                          ))}
                        </select>
                        {assignedPlayer && (
                          <button
                            type="button"
                            className="rounded-full border border-red-400/40 bg-red-500/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-red-200 transition hover:bg-red-500/30"
                            onClick={() => handleUnassign(slot.id)}
                          >
                            Remove Assignment
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-emerald-500/20 bg-white/5 p-6 shadow-lg shadow-emerald-500/15 backdrop-blur">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Bench And Talent Pool
                  </h2>
                  <p className="mt-1 text-sm text-emerald-100/80">
                    Rotate fresh legs or recruit academy graduates to cover every
                    scenario.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center text-xs uppercase tracking-widest text-emerald-100/70 sm:grid-cols-4">
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-900/40 px-4 py-2">
                    Avg Rating {averageRating}
                  </span>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-900/40 px-4 py-2">
                    XI Filled {assignedPlayers.length}/{slots.length}
                  </span>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-900/40 px-4 py-2">
                    Bench {benchPlayers.length}
                  </span>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-900/40 px-4 py-2">
                    Chemistry {chemistry}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                {(["GK", "DEF", "MID", "FWD"] as PlayerRole[]).map((role) => {
                  const group = benchByRole[role] ?? [];
                  if (group.length === 0) {
                    return null;
                  }

                  return (
                    <div key={role} className="rounded-2xl border border-emerald-500/20 bg-emerald-900/30 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">
                          {roleDisplayNames[role]} Depth
                        </h3>
                        <span className="text-xs uppercase tracking-widest text-emerald-100/60">
                          {group.length} available
                        </span>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {group
                          .slice()
                          .sort((first, second) => second.rating - first.rating)
                          .map((player) => (
                            <div
                              key={player.id}
                              className="flex items-center justify-between rounded-2xl border border-emerald-500/20 bg-emerald-950/60 px-4 py-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-white">
                                  #{player.number} {player.name}
                                </p>
                                <p className="text-xs text-emerald-100/70">
                                  {player.nationality} - {player.foot} footed - OVR {player.rating}
                                </p>
                              </div>
                              <button
                                type="button"
                                className="rounded-full border border-red-400/40 bg-red-500/20 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-red-200 transition hover:bg-red-500/30"
                                onClick={() => handleRemovePlayer(player.id)}
                              >
                                Release
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-900/30 p-6" onSubmit={handleAddPlayer}>
                <h3 className="text-base font-semibold text-white">
                  Recruit New Player
                </h3>
                <p className="mt-1 text-xs text-emerald-100/70">
                  Add emerging talents or transfer targets to your rotation.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Full Name
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.name}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          name: event.target.value,
                        }))
                      }
                      placeholder="Player name"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Role
                    </label>
                    <select
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.role}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          role: event.target.value as PlayerRole,
                        }))
                      }
                    >
                      {(["GK", "DEF", "MID", "FWD"] as PlayerRole[]).map((role) => (
                        <option key={role} value={role}>
                          {roleDisplayNames[role]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Nationality
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.nationality}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          nationality: event.target.value,
                        }))
                      }
                      placeholder="Country"
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Preferred Foot
                    </label>
                    <select
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.foot}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          foot: event.target.value as Footedness,
                        }))
                      }
                    >
                      {footOptions.map((footedness) => (
                        <option key={footedness} value={footedness}>
                          {footedness}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Rating
                    </label>
                    <input
                      type="number"
                      min={40}
                      max={99}
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.rating}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          rating: Number(event.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Squad Number
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.number}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          number: Number(event.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs uppercase tracking-widest text-emerald-100/70">
                      Archetype Or Role Description
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-emerald-500/30 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-50 outline-none focus:ring-2 focus:ring-amber-300"
                      value={newPlayerForm.archetype}
                      onChange={(event) =>
                        setNewPlayerForm((previous) => ({
                          ...previous,
                          archetype: event.target.value,
                        }))
                      }
                      placeholder="Example: Deep Lying Playmaker"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-amber-300 px-5 py-3 text-sm font-semibold uppercase tracking-widest text-slate-900 transition hover:bg-amber-200"
                >
                  Add Player To Squad
                </button>
              </form>
            </section>
          </div>

          <div className="flex flex-col gap-8">
            <section className="rounded-3xl border border-emerald-500/30 bg-white/5 p-6 shadow-xl shadow-emerald-500/20 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">Tactical Board</h2>
              <p className="mt-1 text-sm text-emerald-100/80">
                Visualize the spatial relationships on a dynamic pitch. Each disc
                reflects your player assignments and overall rating profile.
              </p>
              <div className="mt-6">
                <Pitch slots={pitchSlots} players={players} />
              </div>
            </section>

            <section className="rounded-3xl border border-emerald-500/30 bg-white/5 p-6 shadow-xl shadow-emerald-500/20 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">Squad Snapshot</h2>
              <p className="mt-1 text-sm text-emerald-100/80">
                A quick read on positional coverage and quality tiers across each
                phase of play.
              </p>
              <div className="mt-5 space-y-4">
                {formationTemplates[formationKey].lines.map((line, lineIndex) => {
                  const lineSlots = slots.filter(
                    (slot) => slot.lineIndex === lineIndex,
                  );

                  return (
                    <div
                      key={`${formationKey}-${line.label}-${lineIndex}`}
                      className="rounded-2xl border border-emerald-500/20 bg-emerald-900/30 p-4"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-widest text-emerald-100/60">
                            {line.label}
                          </p>
                          <h3 className="text-base font-semibold text-white">
                            {line.count} role{line.count > 1 ? "s" : ""} - filled {
                              lineSlots.filter((slot) =>
                                players.some((player) => player.slotId === slot.id),
                              ).length
                            }
                            /{lineSlots.length}
                          </h3>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-emerald-100/70">
                          <span>Slots {totalRoleSlots[line.role]}</span>
                          <span>
                            Assigned {roleCoverage[line.role]} | Depth {(
                              benchByRole[line.role]?.length ?? 0
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-3">
                        {lineSlots.map((slot) => {
                          const player = players.find(
                            (candidate) => candidate.slotId === slot.id,
                          );

                          return (
                            <span
                              key={slot.id}
                              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${
                                player
                                  ? "border-emerald-400/40 bg-emerald-300/20 text-emerald-50"
                                  : "border-emerald-500/20 bg-emerald-900/50 text-emerald-100/70"
                              }`}
                            >
                              <span className="text-xs font-semibold uppercase tracking-widest">
                                {slot.role}
                              </span>
                              <span>
                                {player
                                  ? `#${player.number} ${player.name} - ${player.rating}`
                                  : slot.label}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

function Pitch({ slots, players }: { slots: PitchSlot[]; players: Player[] }) {
  const assignments = useMemo(() => {
    const map = new Map<string, Player>();
    players.forEach((player) => {
      if (player.slotId) {
        map.set(player.slotId, player);
      }
    });
    return map;
  }, [players]);

  return (
    <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/70 p-6 shadow-xl shadow-emerald-500/20">
      <div className="relative aspect-[65/100] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900">
        <PitchLines />
        {slots.map((slot) => {
          const player = assignments.get(slot.id);
          return (
            <div
              key={slot.id}
              style={{
                left: `${slot.position.x}%`,
                top: `${slot.position.y}%`,
              }}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
            >
              <div
                className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border text-sm font-semibold shadow-lg transition ${
                  player
                    ? "border-amber-200 bg-amber-300 text-slate-900 shadow-amber-200/50"
                    : "border-white/20 bg-white/10 text-emerald-100"
                }`}
              >
                <span className="text-lg font-bold">
                  {player ? player.number : slot.role}
                </span>
                <span className="text-[0.6rem] uppercase tracking-widest">
                  {player ? `OVR ${player.rating}` : "Open"}
                </span>
              </div>
              <div className="text-center text-xs text-emerald-100/80">
                <p className="font-semibold text-white">
                  {player ? player.name : slot.label}
                </p>
                <p className="text-[0.6rem] uppercase tracking-widest text-emerald-100/70">
                  {player ? player.archetype : roleDisplayNames[slot.role]}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PitchLines() {
  return (
    <>
      <div className="absolute inset-4 rounded-[32px] border-2 border-white/25" />
      <div className="absolute left-1/2 top-4 bottom-4 w-[2px] -translate-x-1/2 bg-white/30" />
      <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/25" />
      <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70" />
      <div className="absolute left-1/2 top-4 h-32 w-40 -translate-x-1/2 rounded-b-[64px] border-2 border-white/20" />
      <div className="absolute left-1/2 bottom-4 h-32 w-40 -translate-x-1/2 rounded-t-[64px] border-2 border-white/20" />
      <div className="absolute left-[20%] top-4 h-16 w-20 rounded-b-[40px] border-2 border-white/15" />
      <div className="absolute right-[20%] top-4 h-16 w-20 rounded-b-[40px] border-2 border-white/15" />
      <div className="absolute left-[20%] bottom-4 h-16 w-20 rounded-t-[40px] border-2 border-white/15" />
      <div className="absolute right-[20%] bottom-4 h-16 w-20 rounded-t-[40px] border-2 border-white/15" />
    </>
  );
}
