import {
  getAnime,
  getAnimeDetail,
  getAnimeCharacters,
  getFeaturedAnime,
} from "../../integrations/anilist/index.mjs";

const searchAnime = async (req, res) => {
  const query = req.query.q || "";
  const page = Number(req.query.page) || 1; // already validated by Zod
  const filter = req.query.filter || "all"; // ignored by service if q exists

  const { items, meta } = await getAnime(query, page, filter);

  res.status(200).json({ status: "success", data: items, meta });
};

const getDetail = async (req, res) => {
  const result = await getAnimeDetail(req.params.id);

  res.status(200).json({ status: "success", data: result });
};

const getCharacters = async (req, res) => {
  const page = Number(req.query.page) || 1; // already validated by Zod
  const perPage = Number(req.query.perPage) || 10;

  const { items, meta } = await getAnimeCharacters(
    req.params.id,
    page,
    perPage,
  );

  res.status(200).json({ status: "success", data: items, meta });
};

const getFeatured = async (req, res) => {
  const items = await getFeaturedAnime();

  res.status(200).json({ status: "success", data: items });
};

export { searchAnime, getDetail, getFeatured, getCharacters };
