export type RescueCase = {
  id: string;
  animal: string;
  kind: string;
  location: string;
  time: string;
  urgency: "Urgent" | "Needs help" | "Safe";
  status: string;
};

export const rescueCases: RescueCase[] = [
  {
    id: "PS-2048",
    animal: "Brown street dog",
    kind: "Dog · injured paw",
    location: "12th Main, Indiranagar",
    time: "8 min ago",
    urgency: "Urgent",
    status: "Rescuer assigned",
  },
  {
    id: "PS-2047",
    animal: "Tabby kitten",
    kind: "Cat · abandoned litter",
    location: "Ulsoor Lake Road",
    time: "22 min ago",
    urgency: "Needs help",
    status: "Looking for a volunteer",
  },
  {
    id: "PS-2046",
    animal: "Parakeet",
    kind: "Bird · unable to fly",
    location: "Old Airport Road",
    time: "41 min ago",
    urgency: "Needs help",
    status: "NGO notified",
  },
];

export const impactStats = [
  { value: "2,480+", label: "animals helped" },
  { value: "94%", label: "rescues responded to" },
  { value: "18 min", label: "average first response" },
];