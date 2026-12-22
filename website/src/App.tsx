import { Route, Routes } from "react-router-dom";
import { Layout } from "@/components/layout";
import { Home } from "@/pages/home";
import { Books } from "@/pages/books";
import { BookReader } from "@/pages/book-reader";
import { Tutorials } from "@/pages/tutorials";
import { TutorialReader } from "@/pages/tutorial-reader";
import { Game } from "@/pages/game";
import { Library } from "@/pages/library";
import { Search } from "@/pages/search";
import { About } from "@/pages/about";
import { NotFound } from "@/pages/not-found";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="books" element={<Books />} />
        <Route path="books/main/:chapter?" element={<BookReader bookId="main-book" />} />
        <Route path="books/workbook/:chapter?" element={<BookReader bookId="companion-workbook" />} />
        <Route path="tutorials" element={<Tutorials />} />
        <Route path="tutorials/:part" element={<TutorialReader />} />
        <Route path="game" element={<Game />} />
        <Route path="library" element={<Library />} />
        <Route path="search" element={<Search />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
