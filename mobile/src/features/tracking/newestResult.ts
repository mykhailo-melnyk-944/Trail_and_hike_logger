// For reads that can overlap, e.g. a refresh every second that sometimes takes longer: each read
// takes a ticket when it starts, and a finished read is shown only if no newer one has been shown
// yet. Otherwise an older result arriving late would put the screen back in time.
export function newestResultGate() {
  let lastTicket = 0;
  let shownTicket = 0;
  return {
    start(): number {
      lastTicket += 1;
      return lastTicket;
    },
    // True when the read may be shown; it then counts as the newest shown.
    show(ticket: number): boolean {
      if (ticket < shownTicket) {
        return false;
      }
      shownTicket = ticket;
      return true;
    },
  };
}
