export default function PetAvatar({ pet, size = 56, lifted = false }) {
  const className = lifted ? 'pet-avatar lifted' : 'pet-avatar'
  if (pet.photo) {
    return (
      <img
        className={className}
        src={pet.photo}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, objectFit: 'cover', background: pet.color }}
      />
    )
  }
  return (
    <span className={className} style={{ width: size, height: size, background: pet.color, fontSize: size * 0.4 }} aria-hidden="true">
      {(pet.name || '?')[0].toUpperCase()}
    </span>
  )
}
