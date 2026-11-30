// Council seats - dev mode data
const mockSeats = [
  { seat_id: 'seat_founders', name: 'Founder Seat', status: 'active', is_founder: true, description: 'Founder council seat' },
  { seat_id: 'seat_001', name: 'Council Seat 1', status: 'active', is_founder: false, description: 'Council seat for general member' },
  { seat_id: 'seat_002', name: 'Council Seat 2', status: 'active', is_founder: false, description: 'Council seat for technical member' },
  { seat_id: 'seat_003', name: 'Council Seat 3', status: 'active', is_founder: false, description: 'Council seat for operations member' },
];

export async function GET() {
  return Response.json({ seats: mockSeats });
}
