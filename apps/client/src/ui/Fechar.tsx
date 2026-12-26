/** O X no canto de todo painel. */
export const Fechar = ({ ao }: { ao: () => void }) => (
  <button type="button" className="fechar fechar-x" aria-label="Fechar" title="Fechar (Esc)" onClick={ao} />
);
