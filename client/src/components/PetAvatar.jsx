export default function PetAvatar({ pet, size = 56, lifted = false }) {
  return (
    <span
      className={lifted ? 'pet-avatar lifted' : 'pet-avatar'}
      style={{ width: size, height: size, background: pet.color, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {(pet.name || '?')[0].toUpperCase()}
    </span>
  )
}
