import type { RoomModule } from '../packages/room-runtime/types';
export const ROOMS: RoomModule[] = [
  { id: 'office-capture', label: 'Office scan · local', build: async () => (await import('./office-capture')).officeCapture.build() },
  { id: 'office-v4', label: 'Wes’s office', build: async () => (await import('./office-v4')).officeV4.build() },
  { id: 'garage-capture', label: 'Garage · local capture', build: async () => (await import('./garage-capture')).garageCapture.build() },
  { id: 'luke-bedroom', label: 'Luke’s bedroom · local capture', build: async () => (await import('./luke-bedroom')).lukeBedroom.build() },
  { id: 'logan-bedroom', label: 'Logan’s bedroom · local capture', build: async () => (await import('./logan-bedroom')).loganBedroom.build() },
];
export const roomById = (id:string|null) => ROOMS.find(r=>r.id===id) ?? ROOMS[0];
export type {BuiltRoom, RoomModule} from '../packages/room-runtime/types';
