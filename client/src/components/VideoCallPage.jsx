import { useParams } from "react-router-dom";
import VideoCall from "./VideoCall";

export default function VideoCallPage() {
  const { appointmentId } = useParams();
  return <VideoCall appointmentId={appointmentId} />;
}