import { Notice } from "./notice";

export default function NotFound() {
  return (
    <Notice title="Invitation not found">
      <p>This link doesn't look right. Please check it with the person who shared it with you.</p>
    </Notice>
  );
}
