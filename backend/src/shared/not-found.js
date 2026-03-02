export function notFoundHandler(_req, res) {
  return res.status(404).json({ error: "Not Found" });
}

