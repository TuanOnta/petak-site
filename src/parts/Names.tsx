// A list of names, such as "merchant, merchant-api". A name never breaks at its hyphen.

export const Names = ({ of }: { of: string }) => (
  <>
    {of.split(', ').map((name, i, all) => (
      <span key={name}>
        <span style={{ whiteSpace: 'nowrap' }}>
          {name}
          {i < all.length - 1 && ','}
        </span>{' '}
      </span>
    ))}
  </>
);
