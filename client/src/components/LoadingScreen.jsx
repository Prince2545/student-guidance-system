export default function LoadingScreen() {
  return (
    <section className="startup stage-enter">
      <div className="startupCard">
        <p className="eyebrow">Intelligent Planning Suite</p>
        <h1>Student Guidance System</h1>
        <p className="subtle">Building your personalized plan...</p>
        <div className="loaderTrack">
          <div className="loaderBar" />
        </div>
      </div>
    </section>
  );
}
