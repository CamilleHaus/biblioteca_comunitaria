import Form from 'next/form';

/** Plain GET form: the search term goes to ?q= and the page fetches on the server. */
export function SearchForm({ action, query, placeholder }: { action: string; query?: string; placeholder: string }) {
  return (
    <Form action={action} className="search-form" role="search">
      <label htmlFor="q" className="visually-hidden">
        Buscar
      </label>
      <input id="q" name="q" type="search" defaultValue={query} placeholder={placeholder} />
      <button type="submit">Buscar</button>
    </Form>
  );
}
