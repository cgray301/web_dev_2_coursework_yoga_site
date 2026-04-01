export function formatSession(session) {
  const formatDateTime = (iso) =>
    iso
      ? new Date(iso).toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  //"...session" lays out all the data from a the session model and copies it, with newly created presentable date/times applied
  return {
    ...session,
    startDisplay: formatDateTime(session.startDateTime),
    endDisplay: formatDateTime(session.endDateTime),
  };
}